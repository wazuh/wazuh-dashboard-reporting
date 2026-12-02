## [v5.0.0]

### Added

| Issue | Comment |
| ----- | ------- |
| [wazuh-dashboard#288](https://github.com/wazuh/wazuh-dashboard/issues/288) | Added notifications plugin in report definition |
| [#47](https://github.com/wazuh/wazuh-dashboard-reporting/issues/47) | Added missing notification channels in the UI |
| [#46](https://github.com/wazuh/wazuh-dashboard-reporting/issues/46) | Added HTML template for e-mail notifications |
| [#51](https://github.com/wazuh/wazuh-dashboard-reporting/issues/51) | Added conditional support for observability dashboards |
| [wazuh-dashboard-plugins#7895](https://github.com/wazuh/wazuh-dashboard-plugins/issues/7895) | Export generate pdf report method |
| [#110](https://github.com/wazuh/wazuh-dashboard-reporting/issues/110) | Added a setting to configure the base URL for the report generated in the notification |

### Changed

| Issue | Comment |
| ----- | ------- |
| [wazuh-dashboard#1779](https://github.com/wazuh/wazuh-dashboard/issues/1779) | Changed the Node.js version used for development and CI from `22.22.0` to `22.23.4` |
| [wazuh-dashboard#1816](https://github.com/wazuh/wazuh-dashboard/issues/1816) | Aligned dependency versions with 4.x |

### Removed

| Issue | Comment |
| ----- | ------- |
| [#54](https://github.com/wazuh/wazuh-dashboard-reporting/issues/54) | Removed OpenSearch references |

### Fixed

| Issue | Comment |
| ----- | ------- |
| [#50](https://github.com/wazuh/wazuh-dashboard-reporting/issues/50) | Fixed invalid date error in report details |
| [#158](https://github.com/wazuh/wazuh-dashboard-reporting/issues/158) | Fixed request error when generating report for save search on discover |
| [#104](https://github.com/wazuh/wazuh-dashboard-reporting/issues/104) | Fixed the validation of the notification plugin |
| [#133](https://github.com/wazuh/wazuh-dashboard-reporting/issues/133) | Fixed custom filter buttons not being rendered in pdf reports |
| [#226](https://github.com/wazuh/wazuh-dashboard-reporting/issues/226) | Fixed the configured report footer missing from the generated report |
| [wazuh-dashboard-plugins#9445](https://github.com/wazuh/wazuh-dashboard-plugins/issues/9445) | Fixed the report success toast closing after 6 seconds, before its Reports link could be clicked |
| [wazuh-dashboard-plugins#9698](https://github.com/wazuh/wazuh-dashboard-plugins/issues/9698) | Fixed reports generated with the AI Assistant panel open leaving a blank area where the panel was |
| [#263](https://github.com/wazuh/wazuh-dashboard-reporting/issues/263) | Fixed on-demand reports from definitions with a relative time range covering the time window of the definition's creation instead of the generation time |
| [#262](https://github.com/wazuh/wazuh-dashboard-reporting/issues/262) | Fixed CSV reports escaping the dots of the column names |
| [#264](https://github.com/wazuh/wazuh-dashboard-reporting/issues/264) | Fixed lowercase report trigger labels, the button name in the notification text and the file format not being selected for saved search report definitions |
| [wazuh-dashboard-plugins#9763](https://github.com/wazuh/wazuh-dashboard-plugins/issues/9763) | Fixed reports generated with a bottom bar left out of reports, such as the CTI registration bar, ending with a blank band where the bar was |

## Prior versions

