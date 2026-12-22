/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  addSuccessOrFailureToast,
  contextMenuCreateReportDefinition,
  getTimeFieldsFromUrl,
  replaceQueryURL,
} from '../context_menu_helpers';

describe('addSuccessOrFailureToast', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    document.body.innerHTML = '<div class="euiGlobalToastList"></div>';
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps the success toast until it is dismissed', () => {
    addSuccessOrFailureToast('success');
    jest.advanceTimersByTime(60000);

    const toast = document.getElementById('reportSuccessToast');
    expect(toast).not.toBeNull();
    expect(toast.style.display).not.toBe('none');
  });

  it('shows a single success toast when reports are generated twice', () => {
    addSuccessOrFailureToast('success');
    addSuccessOrFailureToast('success');

    expect(document.querySelectorAll('#reportSuccessToast')).toHaveLength(1);
  });

  it('still hides the failure toast after 6 seconds', () => {
    addSuccessOrFailureToast('failure');
    jest.advanceTimersByTime(6000);

    expect(document.getElementById('reportFailureToast').style.display).toBe(
      'none'
    );
  });
});

describe('contextMenuCreateReportDefinition', () => {
  const dashboardUrl = (from, to) =>
    `http://localhost/app/dashboards#/view/abc?_g=(time:(from:${from},to:${to}))`;
  const originalLocation = window.location;
  let assign;

  beforeEach(() => {
    assign = jest.fn();
    delete window.location;
  });

  afterEach(() => {
    window.location = originalLocation;
  });

  const setUrl = (href) => {
    window.location = { href, assign };
  };

  it('keeps the raw relative time range of the dashboard', () => {
    setUrl(dashboardUrl('now-15m', 'now'));

    expect(getTimeFieldsFromUrl()).toMatchObject({
      raw_time_from: 'now-15m',
      raw_time_to: 'now',
    });

    contextMenuCreateReportDefinition(dashboardUrl('now-15m', 'now'));
    expect(assign).toHaveBeenCalledWith(
      'reports-dashboards#/create?previous=dashboard:abc?timeFrom=now-15m?timeTo=now'
    );
  });

  it('keeps the absolute time range of the dashboard', () => {
    const from = '2026-11-01T00:00:00.000Z';
    const to = '2026-11-02T00:00:00.000Z';
    setUrl(dashboardUrl(`'${from}'`, `'${to}'`));

    contextMenuCreateReportDefinition(dashboardUrl(`'${from}'`, `'${to}'`));
    expect(assign).toHaveBeenCalledWith(
      `reports-dashboards#/create?previous=dashboard:abc?timeFrom=${from}?timeTo=${to}`
    );
  });
});

describe('replaceQueryURL', () => {
  const dashboardPath = '/app/dashboards#/view/abc';
  const relativeTime = 'time:(from:now-7d,to:now)';
  const absoluteTime =
    "time:(from:'2026-12-15T10:00:00.000Z',to:'2026-12-22T10:00:00.000Z')";
  const filters =
    'filters:!((meta:(key:host.name,params:(query:unknown-host))))';

  beforeEach(() => {
    jest.useFakeTimers('modern');
    jest.setSystemTime(new Date('2026-12-22T10:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    [
      'replaces a relative time range with dates',
      `_g=(${relativeTime})`,
      `_g=(${absoluteTime})`,
    ],
    [
      'keeps an absolute time range',
      `_g=(${absoluteTime})`,
      `_g=(${absoluteTime})`,
    ],
    [
      'keeps a pinned filter with `now` before the time range',
      `_g=(${filters},${relativeTime})&_a=(${filters})`,
      `_g=(${filters},${absoluteTime})&_a=(${filters})`,
    ],
    [
      'keeps an app state with `now` before the time range',
      `_a=(${filters})&_g=(${relativeTime})`,
      `_a=(${filters})&_g=(${absoluteTime})`,
    ],
  ])('%s', (_title, params, expected) => {
    expect(replaceQueryURL(`http://localhost${dashboardPath}?${params}`)).toBe(
      `${dashboardPath}?${expected}`
    );
  });
});
