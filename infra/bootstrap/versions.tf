# D-27: OpenTofu is the infrastructure tool and provider versions are pinned.
terraform {
  required_version = "= 1.13.11"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "8.10.0"
    }
  }

  # D-24: remote state in private versioned GCS bucket (NFR-06).
  backend "gcs" {
    bucket = "kidplanner-infra-states"
    prefix = "bootstrap"
  }
}
