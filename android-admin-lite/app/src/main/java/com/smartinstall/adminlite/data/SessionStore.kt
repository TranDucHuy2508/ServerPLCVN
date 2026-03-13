package com.smartinstall.adminlite.data

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStoreFile
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import java.io.IOException

data class SessionState(
  val baseUrl: String = "http://10.0.2.2:5050/",
  val token: String = "",
  val username: String = "",
  val role: String = ""
)

class SessionStore(context: Context) {
  private val dataStore = PreferenceDataStoreFactory.create(
    produceFile = { context.preferencesDataStoreFile("admin_lite_session.preferences_pb") }
  )

  private val keyBaseUrl = stringPreferencesKey("base_url")
  private val keyToken = stringPreferencesKey("token")
  private val keyUsername = stringPreferencesKey("username")
  private val keyRole = stringPreferencesKey("role")

  val sessionFlow: Flow<SessionState> = dataStore.data
    .catch { ex ->
      if (ex is IOException) emit(emptyPreferences()) else throw ex
    }
    .map { pref ->
      SessionState(
        baseUrl = pref[keyBaseUrl] ?: "http://10.0.2.2:5050/",
        token = pref[keyToken] ?: "",
        username = pref[keyUsername] ?: "",
        role = pref[keyRole] ?: ""
      )
    }

  suspend fun saveBaseUrl(baseUrl: String) {
    dataStore.edit { pref ->
      pref[keyBaseUrl] = baseUrl.trim()
    }
  }

  suspend fun saveLogin(token: String, username: String, role: String) {
    dataStore.edit { pref ->
      pref[keyToken] = token
      pref[keyUsername] = username
      pref[keyRole] = role
    }
  }

  suspend fun clearLogin() {
    dataStore.edit { pref ->
      pref.remove(keyToken)
      pref.remove(keyUsername)
      pref.remove(keyRole)
    }
  }
}
