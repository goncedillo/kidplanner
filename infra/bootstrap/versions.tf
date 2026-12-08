# D-27: OpenTofu is the infrastructure tool and provider versions are pinned.
terraform {
  required_version = "= 1.13.9"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "8.10.0"
    }
    neon = {
      source  = "kislerdm/neon"
      version = "0.18.0"
    }
  }

  # D-24: configure the private versioned GCS state bucket after bootstrap inputs
  # are confirmed. Keep backend configuration out of the initial scaffold.
  # backend "gcs" {}
}
