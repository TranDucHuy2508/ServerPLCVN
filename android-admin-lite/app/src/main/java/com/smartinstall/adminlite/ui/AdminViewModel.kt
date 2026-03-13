package com.smartinstall.adminlite.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.smartinstall.adminlite.data.AdminRepository
import com.smartinstall.adminlite.data.RepoResult
import com.smartinstall.adminlite.data.SessionState
import com.smartinstall.adminlite.data.SessionStore
import com.smartinstall.adminlite.model.DownloadRequestDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AdminUiState(
  val loading: Boolean = false,
  val loggedIn: Boolean = false,
  val baseUrl: String = "http://10.0.2.2:5050/",
  val username: String = "",
  val role: String = "",
  val loginUsername: String = "",
  val loginPassword: String = "",
  val requests: List<DownloadRequestDto> = emptyList(),
  val filterStatus: String = "PENDING",
  val error: String? = null,
  val message: String? = null
)

class AdminViewModel(
  private val store: SessionStore,
  private val repo: AdminRepository
) : ViewModel() {
  private val _ui = MutableStateFlow(AdminUiState())
  val ui: StateFlow<AdminUiState> = _ui.asStateFlow()

  init {
    viewModelScope.launch {
      store.sessionFlow.collect { session ->
        repo.setCurrentSession(session)
        _ui.update {
          it.copy(
            baseUrl = session.baseUrl,
            loggedIn = session.token.isNotBlank(),
            username = session.username,
            role = session.role
          )
        }
        if (session.token.isNotBlank()) {
          loadRequests()
        }
      }
    }
  }

  fun onBaseUrlChange(baseUrl: String) {
    _ui.update { it.copy(baseUrl = baseUrl) }
  }

  fun onLoginUsernameChange(v: String) {
    _ui.update { it.copy(loginUsername = v) }
  }

  fun onLoginPasswordChange(v: String) {
    _ui.update { it.copy(loginPassword = v) }
  }

  fun onFilterStatusChange(status: String) {
    _ui.update { it.copy(filterStatus = status) }
    loadRequests()
  }

  fun saveServerConfig() {
    viewModelScope.launch {
      store.saveBaseUrl(_ui.value.baseUrl)
      _ui.update { it.copy(message = "Da luu server URL", error = null) }
    }
  }

  fun login() {
    val username = ui.value.loginUsername.trim()
    val password = ui.value.loginPassword
    if (username.isBlank() || password.isBlank()) {
      _ui.update { it.copy(error = "Nhap username/password", message = null) }
      return
    }

    viewModelScope.launch {
      _ui.update { it.copy(loading = true, error = null, message = null) }
      store.saveBaseUrl(ui.value.baseUrl)
      repo.setCurrentSession(SessionState(baseUrl = ui.value.baseUrl))
      when (val result = repo.login(username, password)) {
        is RepoResult.Ok -> {
          _ui.update {
            it.copy(
              loading = false,
              loggedIn = true,
              username = result.data.user.username,
              role = result.data.user.role,
              loginPassword = "",
              message = "Dang nhap thanh cong"
            )
          }
          loadRequests()
        }

        is RepoResult.Err -> {
          _ui.update { it.copy(loading = false, error = result.message) }
        }
      }
    }
  }

  fun loadRequests() {
    if (!ui.value.loggedIn) return
    viewModelScope.launch {
      _ui.update { it.copy(loading = true, error = null, message = null) }
      when (val result = repo.listDownloadRequests(ui.value.filterStatus)) {
        is RepoResult.Ok -> _ui.update { it.copy(loading = false, requests = result.data) }
        is RepoResult.Err -> _ui.update { it.copy(loading = false, error = result.message) }
      }
    }
  }

  fun approve(requestId: Long, note: String?, expiresMinutes: Int) {
    val actor = ui.value.username.ifBlank { "android-admin" }
    viewModelScope.launch {
      _ui.update { it.copy(loading = true, error = null) }
      when (val result = repo.approve(requestId, actor, note, expiresMinutes)) {
        is RepoResult.Ok -> {
          _ui.update { it.copy(loading = false, message = "Da duyet request #$requestId") }
          loadRequests()
        }

        is RepoResult.Err -> _ui.update { it.copy(loading = false, error = result.message) }
      }
    }
  }

  fun reject(requestId: Long, note: String) {
    val actor = ui.value.username.ifBlank { "android-admin" }
    if (note.isBlank()) {
      _ui.update { it.copy(error = "Nhap ly do tu choi", message = null) }
      return
    }
    viewModelScope.launch {
      _ui.update { it.copy(loading = true, error = null) }
      when (val result = repo.reject(requestId, actor, note)) {
        is RepoResult.Ok -> {
          _ui.update { it.copy(loading = false, message = "Da tu choi request #$requestId") }
          loadRequests()
        }

        is RepoResult.Err -> _ui.update { it.copy(loading = false, error = result.message) }
      }
    }
  }

  fun logout() {
    viewModelScope.launch {
      repo.logout()
      _ui.update {
        it.copy(
          loggedIn = false,
          username = "",
          role = "",
          requests = emptyList(),
          message = "Da dang xuat"
        )
      }
    }
  }

  class Factory(
    private val store: SessionStore,
    private val repo: AdminRepository
  ) : ViewModelProvider.Factory {
    @Suppress("UNCHECKED_CAST")
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
      return AdminViewModel(store, repo) as T
    }
  }
}
