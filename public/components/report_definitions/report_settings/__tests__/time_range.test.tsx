/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, waitFor } from '@testing-library/react';
import 'babel-polyfill';
import 'regenerator-runtime';
import { TimeRangeSelect } from '../time_range';

const buildRequest = () => ({
  report_params: { core_params: { time_duration: '' } },
});

const renderSelect = (props = {}) => {
  const timeRange = { timeFrom: new Date(), timeTo: new Date() };
  const reportDefinitionRequest = buildRequest();
  render(
    <TimeRangeSelect
      reportDefinitionRequest={reportDefinitionRequest}
      timeRange={timeRange}
      showTimeRangeError={false}
      {...props}
    />
  );
  return { timeRange, reportDefinitionRequest };
};

const mockHttpGet = (coreParams) => ({
  get: jest.fn().mockResolvedValue({
    report_definition: { report_params: { core_params: coreParams } },
  }),
});

describe('<TimeRangeSelect /> relative flag', () => {
  // Freeze the clock: the code reads "now" more than once, and a millisecond
  // passing in between would turn PT30M into PT30M0.001S.
  beforeEach(() =>
    jest
      .spyOn(Date, 'now')
      .mockReturnValue(Date.parse('2026-12-01T12:00:00.000Z'))
  );
  afterEach(() => {
    jest.restoreAllMocks();
    window.history.pushState({}, '', '/');
  });

  test('default "Last 30 minutes" is relative', () => {
    const { timeRange, reportDefinitionRequest } = renderSelect();

    expect(timeRange.isRelative).toBe(true);
    expect(
      reportDefinitionRequest.report_params.core_params.time_duration
    ).toBe('PT30M');
  });

  test('context menu with a relative range stays relative', () => {
    window.history.pushState(
      {},
      '',
      '/#/create?previous=dashboard:id?timeFrom=now-15m?timeTo=now'
    );
    const { timeRange } = renderSelect();

    expect(timeRange.isRelative).toBe(true);
  });

  test('context menu with "Today" rounds the end up to the end of the day', () => {
    window.history.pushState(
      {},
      '',
      '/#/create?previous=dashboard:id?timeFrom=now/d?timeTo=now/d'
    );
    const { timeRange, reportDefinitionRequest } = renderSelect();

    expect(timeRange.timeTo.isAfter(timeRange.timeFrom)).toBe(true);
    expect(
      reportDefinitionRequest.report_params.core_params.time_duration
    ).not.toBe('PT0S');
  });

  test('context menu with an absolute range is absolute', () => {
    window.history.pushState(
      {},
      '',
      '/#/create?previous=dashboard:id?timeFrom=2026-11-01T00:00:00.000Z?timeTo=2026-11-02T00:00:00.000Z'
    );
    const { timeRange } = renderSelect();

    expect(timeRange.isRelative).toBe(false);
  });

  test('edit keeps a stored absolute range', async () => {
    const { timeRange } = renderSelect({
      edit: true,
      id: 'id',
      httpClientProps: mockHttpGet({
        time_duration: 'PT24H',
        timeFrom: '2026-11-01T00:00:00.000Z',
        timeTo: '2026-11-02T00:00:00.000Z',
      }),
    });

    await waitFor(() => expect(timeRange.isRelative).toBe(false));
    expect(timeRange.timeFrom.toISOString()).toBe('2026-11-01T00:00:00.000Z');
  });

  test('edit without a stored absolute range is relative', async () => {
    const { timeRange, reportDefinitionRequest } = renderSelect({
      edit: true,
      id: 'id',
      httpClientProps: mockHttpGet({ time_duration: 'PT30M' }),
    });

    await waitFor(() => expect(timeRange.isRelative).toBe(true));
    expect(
      reportDefinitionRequest.report_params.core_params.time_duration
    ).toBe('PT30M');
  });
});
