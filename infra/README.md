# Infrastructure

This directory contains the OpenTofu configuration for durable production infrastructure. It follows D-24 and D-27.

## Layout

- `bootstrap/`: root for the GCP project APIs and remote-state bucket. It is applied rarely and manually.
- `modules/`: reusable modules, one concern per module.
- `envs/prod/`: production root with state isolated from bootstrap.

The scaffold intentionally creates no cloud resources. Bootstrap inputs and provider credentials are pending owner configuration.

## State, secrets, and credentials

- Never commit state (`*.tfstate*`), secret variable files (`*.tfvars`), provider credentials, API keys, or private keys.
- Only non-secret examples ending in `*.tfvars.example` may be committed. The checked-in example contains variable names only.
- Never commit `.terraform/`; provider installations are reproducible from the committed `.terraform.lock.hcl` files.
- Production state must ultimately use a private, versioned GCS bucket (D-24).
- Keep provider credentials in approved credential stores or short-lived local/CI authentication, not in configuration files.

## Per-root checks

Run these commands independently for each configured root (`bootstrap` and `envs/prod`):

```bash
tofu fmt -check

tofu init -backend=false
tofu validate
```

Formatting for the whole infrastructure tree can be checked from the repository root:

```bash
tofu fmt -check -recursive infra
```

`tofu init -backend=false` is intentional while bootstrap and remote-state inputs are not yet provisioned. Do not run `tofu apply` from this scaffold. After resources are configured, review a credentialed plan before any apply.
