/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

// WAZUH: file added to cover the header of the in-context report (issue wazuh-dashboard-plugins#9804)

import { generateInContextPDFReport } from '../context_menu';

jest.mock('../context_menu_helpers', () => ({
  ...jest.requireActual('../context_menu_helpers'),
  displayLoadingModal: jest.fn(),
  addSuccessOrFailureToast: jest.fn(),
  getTimeFieldsFromUrl: () => ({
    time_from: { valueOf: () => 0 },
    time_to: { valueOf: () => 1 },
    time_duration: 'PT1S',
  }),
  replaceQueryURL: (url) => url,
}));
jest.mock('../../visual_report/generate_report', () => ({
  generateReport: jest.fn(),
}));
jest.mock('../../utils/settings_service', () => ({
  uiSettingsService: { getSearchParams: () => ({}), get: jest.fn() },
}));

const REPORT_URL =
  'https://localhost:5601/app/dashboards#/view/dashboard-id?_g=()';

/** Resolves with the body sent to the generateReport route. */
const reportRequestBody = () =>
  new Promise((resolve) => {
    global.fetch = jest.fn((url, options) => {
      if (String(url).includes('/reporting/generateReport')) {
        resolve(JSON.parse(options.body));
      }
      return Promise.resolve({
        status: 404,
        text: async () => '',
        json: async () => ({}),
      });
    });
  });

describe('generateInContextPDFReport', () => {
  it('sends the header given by the caller', async () => {
    const body = reportRequestBody();

    generateInContextPDFReport(REPORT_URL, {
      header: '# Vulnerability Detection',
    });

    const coreParams = (await body).report_definition.report_params.core_params;
    expect(coreParams.header).toBe('# Vulnerability Detection');
    expect(coreParams.report_format).toBe('pdf');
  });

  it('sends no header when the caller gives none', async () => {
    const body = reportRequestBody();

    generateInContextPDFReport(REPORT_URL);

    const coreParams = (await body).report_definition.report_params.core_params;
    expect(coreParams).not.toHaveProperty('header');
  });
});
