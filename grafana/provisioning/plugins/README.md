# Grafana plugin provisioning

Grafana reads this folder at startup, like the `alerting`, `dashboards` and `datasources`
folders next to it, to configure plugins from YAML files instead of the UI.

We don't provision any plugin, so the folder only holds this file. It still has to exist:
Grafana logs an error at every startup when it is missing, and git doesn't keep empty
folders.
