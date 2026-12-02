/*
 * Copyright OpenSearch Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import moment from 'moment';
import { definitionInputValidation } from '../utils';

const buildMetadata = () => ({
  report_params: {
    report_name: 'test report',
    report_source: 'Dashboard',
    description: '',
    core_params: {
      base_url: '/app/dashboards#/view/id',
      report_format: 'pdf',
      time_duration: 'PT30M',
      timeFrom: new Date('2026-12-01T13:03:43.104Z'),
      timeTo: new Date('2026-12-01T13:33:43.104Z'),
    },
  },
  delivery: {
    configIds: [],
    title: '',
    textDescription: '',
    htmlDescription: '',
  },
  trigger: { trigger_type: 'On demand' },
});

const validate = (metadata, timeRange) => {
  const noop = jest.fn();
  return definitionInputValidation(
    metadata,
    false,
    noop,
    noop,
    noop,
    noop,
    noop,
    timeRange,
    noop,
    noop
  );
};

describe('definitionInputValidation time range', () => {
  const timeTo = new Date(moment.now() - 1000);
  const timeFrom = new Date(timeTo.getTime() - 30 * 60 * 1000);

  test('does not store timeFrom/timeTo for a relative range', async () => {
    const metadata = buildMetadata();
    const error = await validate(metadata, {
      timeFrom,
      timeTo,
      isRelative: true,
    });

    expect(error).toBe(false);
    expect(metadata.report_params.core_params).not.toHaveProperty('timeFrom');
    expect(metadata.report_params.core_params).not.toHaveProperty('timeTo');
    expect(metadata.report_params.core_params.time_duration).toBe('PT30M');
  });

  test('stores timeFrom/timeTo for an absolute range', async () => {
    const metadata = buildMetadata();
    const error = await validate(metadata, {
      timeFrom,
      timeTo,
      isRelative: false,
    });

    expect(error).toBe(false);
    expect(metadata.report_params.core_params.timeFrom).toBe(timeFrom);
    expect(metadata.report_params.core_params.timeTo).toBe(timeTo);
  });

  test('flags an invalid range and leaves the stored range untouched', async () => {
    const metadata = buildMetadata();
    const stored = { ...metadata.report_params.core_params };
    const error = await validate(metadata, {
      timeFrom,
      timeTo: new Date(moment.now() + 60 * 60 * 1000),
      isRelative: true,
    });

    expect(error).toBe(true);
    expect(metadata.report_params.core_params).toEqual(stored);
  });
});
