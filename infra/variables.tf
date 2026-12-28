variable "public_base_url" {
  description = "URL pública (https://<id>.cloudfront.net). Vazia no primeiro apply; alimenta FRONTEND_URL."
  type        = string
  default     = ""
}

variable "neon_pooler_url" {
  description = "URL JDBC do Neon pelo endpoint -pooler (jdbc:postgresql://...)."
  type        = string
}

variable "neon_user" {
  description = "Usuário do banco no Neon."
  type        = string
  sensitive   = true
}

variable "neon_password" {
  description = "Senha do banco no Neon."
  type        = string
  sensitive   = true
}

variable "github_repository" {
  description = "Repositório no formato owner/repo, usado na confiança OIDC."
  type        = string
}

variable "lambda_zip_path" {
  description = "Caminho do zip do backend (backend/target/archmind-lambda.zip) usado na criação da função."
  type        = string
}

variable "github_oidc_sub_prefix" {
  description = "Prefixo do sub do token OIDC no formato com IDs (repo:owner@id/repo@id). Vazio aceita só repo:owner/repo."
  type        = string
  default     = ""
}

variable "github_oidc_provider_arn" {
  description = "ARN de um provider OIDC do GitHub já existente na conta. Vazio cria o provider."
  type        = string
  default     = ""
}
