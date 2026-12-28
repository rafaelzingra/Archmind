provider "aws" {
  region = "us-east-1"

  default_tags {
    tags = {
      project = "archmind"
    }
  }
}

data "aws_caller_identity" "current" {}

locals {
  name          = "archmind"
  function_name = "archmind-backend"
  ssm_prefix    = "/archmind/prod"
}
