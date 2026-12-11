/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

// WAZUH: file added to cover the report footer missing from the capture (issue #226)

import html2canvas from 'html2canvas';
import { generateReport } from '../generate_report';
import { uiSettingsService } from '../../utils/settings_service';

jest.mock('html2canvas', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('jspdf', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('tesseract.js', () => ({ createWorker: jest.fn() }));
jest.mock('uuid', () => ({ v1: () => 'test-uuid' }));
jest.mock('../../utils/settings_service', () => ({
  uiSettingsService: {
    get: jest.fn(),
    getHttpClient: jest.fn(),
  },
}));

const HEADER_MARKER = 'UXA2-HEADER-MARKER';
const FOOTER_MARKER = 'UXA2-FOOTER-MARKER';

const buildReport = () => ({
  report_definition: {
    report_params: {
      report_name: 'test report',
      report_source: 'Dashboard',
      core_params: {
        report_format: 'png',
        header: HEADER_MARKER,
        footer: FOOTER_MARKER,
      },
    },
  },
});

/**
 * `html2canvas` is mocked, so it never calls `onclone`. Snapshot the state of the
 * document at the moment it is called, which is what a real capture rasterises.
 */
const captureCallState = () => {
  const state: {
    html?: string;
    height?: number;
    footerBottom?: number;
    footerPosition?: string;
  } = {};
  (html2canvas as jest.Mock).mockImplementation((_element, options) => {
    state.html = document.body.innerHTML;
    state.height = options.height;
    const footer = document.querySelector('#reportingFooter');
    const footerWrapper = footer?.closest<HTMLElement>('.reportWrapper');
    state.footerPosition = footerWrapper?.style.position;
    state.footerBottom = footer
      ? footer.getBoundingClientRect().bottom + window.scrollY
      : undefined;
    return Promise.resolve({
      width: 100,
      height: 100,
      toDataURL: () => 'data:image/png;base64,',
    });
  });
  return state;
};

describe('generateReport', () => {
  beforeEach(() => {
    // The PNG branch downloads through an anchor, which jsdom cannot navigate
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation();
    document.body.innerHTML = '<div id="dashboardViewport">content</div>';
    (uiSettingsService.getHttpClient as jest.Mock).mockReturnValue({
      get: jest.fn().mockResolvedValue(buildReport()),
    });
  });

  it.each([
    ['foreign object rendering enabled', true],
    ['foreign object rendering disabled', false],
  ])(
    'captures the header and the footer with %s',
    async (_name, useForeignObjectRendering) => {
      (uiSettingsService.get as jest.Mock).mockImplementation((key: string) =>
        key === 'reporting:useFOR' ? useForeignObjectRendering : false
      );
      const state = captureCallState();

      await generateReport('report-id', 0);

      expect(state.html).toContain(HEADER_MARKER);
      expect(state.html).toContain(FOOTER_MARKER);
      // The footer must fit inside the captured area, otherwise it is cropped out
      expect(state.height).toBeGreaterThanOrEqual(state.footerBottom!);
      /* `html2canvas` lays the clone out in a viewport as tall as the capture, which
       * inflates the `vh`/`%` sized ancestors of the footer and pushes it off the
       * bottom edge unless it is pinned out of the flow.
       */
      expect(state.footerPosition).toBe('absolute');
    }
  );

  it('removes the injected header, footer and styles once done', async () => {
    (uiSettingsService.get as jest.Mock).mockImplementation(
      (key: string) => key === 'reporting:useFOR'
    );
    captureCallState();

    await generateReport('report-id', 0);

    expect(document.querySelectorAll('.reportWrapper')).toHaveLength(0);
    expect(document.querySelectorAll('.reportInjectedStyles')).toHaveLength(0);
  });

  // WAZUH: issue wazuh-dashboard-plugins#9804
  it('captures the clone without the scrollbar of the page', async () => {
    (uiSettingsService.get as jest.Mock).mockReturnValue(false);
    const clone = document.implementation.createHTMLDocument('clone');
    clone.body.innerHTML = '<div id="dashboardViewport">content</div>';
    (html2canvas as jest.Mock).mockImplementation((_element, options) => {
      options.onclone(clone);
      return Promise.resolve({
        width: 100,
        height: 100,
        toDataURL: () => 'data:image/png;base64,',
      });
    });

    await generateReport('report-id', 0);

    expect(clone.documentElement.style.overflow).toBe('visible');
    expect(clone.body.style.overflow).toBe('visible');
  });

  // WAZUH: issue wazuh-dashboard-plugins#9698
  describe('with the AI Assistant panel', () => {
    const WINDOW_WIDTH = 1400;
    const PANEL_LEFT = 900;

    const renderPage = (panel?: { testSubj: string; left: number }) => {
      document.body.innerHTML =
        '<div id="opensearch-dashboards-body"><div id="dashboardViewport">content</div></div>';
      if (panel) {
        const element = document.createElement('div');
        element.className = 'osdSidecarFlyout osdSidecarFlyout--dockedRight';
        element.setAttribute('data-test-subj', panel.testSubj);
        document.body.appendChild(element);
      }
      jest
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: HTMLElement) {
          if (this.id === 'opensearch-dashboards-body') {
            return { width: WINDOW_WIDTH, top: 0, height: 0 } as DOMRect;
          }
          if (panel && this.dataset.testSubj === panel.testSubj) {
            return { left: panel.left, top: 0, height: 0 } as DOMRect;
          }
          return { width: 0, top: 0, height: 0, bottom: 0 } as DOMRect;
        });
    };

    const captureOptions = () => {
      const state: {
        options?: { width: number; windowWidth: number };
        headerWidth?: string;
        footerWidth?: string;
      } = {};
      (html2canvas as jest.Mock).mockImplementation((_element, options) => {
        state.options = options;
        const wrapperOf = (selector: string) =>
          document
            .querySelector(selector)
            ?.closest<HTMLElement>('.reportWrapper');
        state.headerWidth = wrapperOf('#reportingHeader')?.style.width;
        state.footerWidth = wrapperOf('#reportingFooter')?.style.width;
        return Promise.resolve({
          width: 100,
          height: 100,
          toDataURL: () => 'data:image/png;base64,',
        });
      });
      return state;
    };

    beforeEach(() => {
      (uiSettingsService.get as jest.Mock).mockReturnValue(false);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('crops the capture, header and footer at the open panel', async () => {
      renderPage({ testSubj: 'wzAiAssistantSidecar', left: PANEL_LEFT });
      const state = captureOptions();

      await generateReport('report-id', 0);

      expect(state.options?.width).toBe(PANEL_LEFT);
      // The clone keeps the window width, so the page keeps its layout
      expect(state.options?.windowWidth).toBe(WINDOW_WIDTH);
      expect(state.headerWidth).toBe(`${PANEL_LEFT}px`);
      expect(state.footerWidth).toBe(`${PANEL_LEFT}px`);
    });

    it.each([
      ['the panel is closed', undefined],
      ['the panel is hidden', { testSubj: 'wzAiAssistantSidecar', left: 0 }],
      [
        'another sidecar is open',
        { testSubj: 'otherSidecar', left: PANEL_LEFT },
      ],
    ])('captures the whole width when %s', async (_name, panel) => {
      renderPage(panel);
      const state = captureOptions();

      await generateReport('report-id', 0);

      expect(state.options?.width).toBe(WINDOW_WIDTH);
      expect(state.options?.windowWidth).toBe(WINDOW_WIDTH);
      expect(state.headerWidth).toBe('');
    });
  });

  // WAZUH: issue wazuh-dashboard-plugins#9763
  describe('with a bottom bar left out of the report', () => {
    // Live page: content, then the bar, then the injected footer
    const CONTENT_HEIGHT = 1000;
    const BAR_HEIGHT = 40;
    const FOOTER_HEIGHT = 60;
    const FOOTER_TOP = CONTENT_HEIGHT + BAR_HEIGHT;
    const PAGE_HEIGHT = FOOTER_TOP + FOOTER_HEIGHT;

    const renderPage = (bar?: { className: string; position: string }) => {
      document.body.innerHTML =
        '<div id="opensearch-dashboards-body"><div id="dashboardViewport">content</div></div>';
      if (bar) {
        const element = document.createElement('section');
        element.className = bar.className;
        element.style.position = bar.position;
        document.body.appendChild(element);
      }
      jest
        .spyOn(document.documentElement, 'scrollHeight', 'get')
        .mockReturnValue(PAGE_HEIGHT);
      jest
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: HTMLElement) {
          if (this.classList.contains('euiBottomBar')) {
            return { height: BAR_HEIGHT, top: CONTENT_HEIGHT } as DOMRect;
          }
          if (this.querySelector('#reportingFooter')) {
            return { height: FOOTER_HEIGHT, top: FOOTER_TOP } as DOMRect;
          }
          return { width: 0, top: 0, height: 0, bottom: 0 } as DOMRect;
        });
    };

    const captureOptions = () => {
      const state: { height?: number; footerTop?: string } = {};
      (html2canvas as jest.Mock).mockImplementation((_element, options) => {
        state.height = options.height;
        state.footerTop = document
          .querySelector('#reportingFooter')
          ?.closest<HTMLElement>('.reportWrapper')?.style.top;
        return Promise.resolve({
          width: 100,
          height: 100,
          toDataURL: () => 'data:image/png;base64,',
        });
      });
      return state;
    };

    beforeEach(() => {
      (uiSettingsService.get as jest.Mock).mockReturnValue(false);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('crops the capture at a sticky bar and moves the footer up', async () => {
      renderPage({
        className: 'euiBottomBar euiBottomBar--sticky hide-for-sharing',
        position: 'sticky',
      });
      const state = captureOptions();

      await generateReport('report-id', 0);

      expect(state.height).toBe(PAGE_HEIGHT - BAR_HEIGHT);
      expect(state.footerTop).toBe(`${CONTENT_HEIGHT}px`);
    });

    it.each([
      ['no bar is shown', undefined],
      [
        'the bar is not left out of the report',
        { className: 'euiBottomBar euiBottomBar--sticky', position: 'sticky' },
      ],
      [
        'the bar is fixed, padding the body instead',
        {
          className: 'euiBottomBar euiBottomBar--fixed hide-for-sharing',
          position: 'fixed',
        },
      ],
    ])('captures the whole height when %s', async (_name, bar) => {
      renderPage(bar);
      const state = captureOptions();

      await generateReport('report-id', 0);

      expect(state.height).toBe(PAGE_HEIGHT);
      expect(state.footerTop).toBe(`${FOOTER_TOP}px`);
    });
  });
});
