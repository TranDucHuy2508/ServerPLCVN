package com.smartinstall.adminlite.model

data class LoginRequest(
  val username: String,
  val password: String
)

data class LoginResponse(
  val token: String,
  val user: UserDto
)

data class UserDto(
  val userId: Int,
  val username: String,
  val fullName: String?,
  val role: String,
  val roleName: String?
)

data class DownloadRequestDto(
  val RequestId: Long,
  val UserId: Int?,
  val Username: String?,
  val SoftwareId: String?,
  val FileName: String?,
  val Status: String?,
  val RequestedAt: String?,
  val ReviewedAt: String?,
  val ReviewedBy: String?,
  val ReviewNote: String?,
  val ExpiresAt: String?
)

data class ApiErrorResponse(
  val ok: Boolean? = null,
  val error: String? = null,
  val code: String? = null,
  val requestId: String? = null
)
