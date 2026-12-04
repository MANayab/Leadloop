# Security policy

## Supported versions

No production release is currently supported. The repository is pre-release.

## Reporting a vulnerability

**Do not report vulnerabilities, secrets or customer data in public issues, discussions or pull requests.**

Use GitHub private vulnerability reporting:

1. Open the repository on GitHub.
2. Select the **Security** tab.
3. Choose **Report a vulnerability** and submit the report privately.
4. Use synthetic examples and omit real customer data.

If **Report a vulnerability** is not visible, private vulnerability reporting may not be enabled. The repository owner must enable it in **Settings → Security → Private vulnerability reporting**. This documentation PR does not change repository settings.

## Scope and response

Authentication, authorization, tenant isolation, data exposure, injection, dependency and workflow vulnerabilities are in scope. Do not test against real users or production data; there is no deployed production service. The maintainer will investigate privately and coordinate a fix before public disclosure when practical. No response-time SLA is promised.
