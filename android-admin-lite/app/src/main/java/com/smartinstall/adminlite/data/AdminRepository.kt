package com.smartinstall.adminlite.data

import com.google.gson.Gson
import com.smartinstall.adminlite.model.ApiErrorResponse
import com.smartinstall.adminlite.model.DownloadRequestDto
import com.smartinstall.adminlite.model.LoginRequest
import com.smartinstall.adminlite.model.LoginResponse
import com.smartinstall.adminlite.network.ApiFactory
import com.smartinstall.adminlite.network.ApprovePayload
import com.smartinstall.adminlite.network.RejectPayload
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

sealed class RepoResult<out T> {
  data class Ok<T>(val data: T) : RepoResult<T>()
  data class Err(val message: String) : RepoResult<Nothing>()
}

class AdminRepository(
  private val sessionStore: SessionStore
) {
  @Volatile
  private var currentSession: SessionState = SessionState()

  fun setCurrentSession(state: SessionState) {
    currentSession = state
  }

  private fun api() = ApiFactory.create(currentSession.baseUrl) { currentSession.token }

  suspend fun login(username: String, password: String): RepoResult<LoginResponse> = withContext(Dispatchers.IO) {
    val response = api().login(LoginRequest(username = username, password = password))
    if (!response.isSuccessful) {
      return@withContext RepoResult.Err(parseHttpError(response.errorBody()?.string(), response.code()))
    }
    val body = response.body() ?: return@withContext RepoResult.Err("Login response is empty")
    if (!body.user.role.equals("ADMIN", ignoreCase = true)) {
      return@withContext RepoResult.Err("Tai khoan khong co quyen admin")
    }
    sessionStore.saveLogin(body.token, body.user.username, body.user.role)
    RepoResult.Ok(body)
  }

  suspend fun listDownloadRequests(status: String?): RepoResult<List<DownloadRequestDto>> = withContext(Dispatchers.IO) {
    val normalizedStatus = status?.trim()?.uppercase()?.takeIf { it.isNotBlank() && it != "ALL" }
    val response = api().getDownloadRequests(normalizedStatus)
    if (!response.isSuccessful) {
      return@withContext RepoResult.Err(parseHttpError(response.errorBody()?.string(), response.code()))
    }
    RepoResult.Ok(response.body() ?: emptyList())
  }

  suspend fun approve(requestId: Long, reviewedBy: String, note: String?, expiresMinutes: Int): RepoResult<Unit> =
    withContext(Dispatchers.IO) {
      val response = api().approve(
        requestId = requestId,
        payload = ApprovePayload(
          reviewedBy = reviewedBy,
          note = note?.trim()?.ifBlank { null },
          expiresMinutes = expiresMinutes
        )
      )
      if (!response.isSuccessful) {
        return@withContext RepoResult.Err(parseHttpError(response.errorBody()?.string(), response.code()))
      }
      RepoResult.Ok(Unit)
    }

  suspend fun reject(requestId: Long, reviewedBy: String, note: String): RepoResult<Unit> =
    withContext(Dispatchers.IO) {
      val response = api().reject(
        requestId = requestId,
        payload = RejectPayload(
          reviewedBy = reviewedBy,
          note = note.trim()
        )
      )
      if (!response.isSuccessful) {
        return@withContext RepoResult.Err(parseHttpError(response.errorBody()?.string(), response.code()))
      }
      RepoResult.Ok(Unit)
    }

  suspend fun logout() {
    sessionStore.clearLogin()
  }

  private fun parseHttpError(raw: String?, code: Int): String {
    if (raw.isNullOrBlank()) {
      return "HTTP $code"
    }
    return try {
      val parsed = Gson().fromJson(raw, ApiErrorResponse::class.java)
      parsed.error ?: "HTTP $code"
    } catch (_: Throwable) {
      "HTTP $code: $raw"
    }
  }
}
