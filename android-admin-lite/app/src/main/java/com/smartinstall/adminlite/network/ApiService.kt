package com.smartinstall.adminlite.network

import com.smartinstall.adminlite.model.DownloadRequestDto
import com.smartinstall.adminlite.model.LoginRequest
import com.smartinstall.adminlite.model.LoginResponse
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

data class ApprovePayload(
  val reviewedBy: String,
  val note: String? = null,
  val expiresMinutes: Int = 60
)

data class RejectPayload(
  val reviewedBy: String,
  val note: String
)

interface ApiService {
  @POST("api/auth/login")
  suspend fun login(@Body payload: LoginRequest): Response<LoginResponse>

  @GET("api/auth/me")
  suspend fun me(): Response<Map<String, Any>>

  @GET("api/admin/download-requests")
  suspend fun getDownloadRequests(@Query("status") status: String? = null): Response<List<DownloadRequestDto>>

  @POST("api/admin/download-requests/{requestId}/approve")
  suspend fun approve(
    @Path("requestId") requestId: Long,
    @Body payload: ApprovePayload
  ): Response<Map<String, Any>>

  @POST("api/admin/download-requests/{requestId}/reject")
  suspend fun reject(
    @Path("requestId") requestId: Long,
    @Body payload: RejectPayload
  ): Response<Map<String, Any>>
}
