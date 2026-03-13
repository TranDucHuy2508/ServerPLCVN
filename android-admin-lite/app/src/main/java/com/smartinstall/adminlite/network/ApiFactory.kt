package com.smartinstall.adminlite.network

import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object ApiFactory {
  fun create(baseUrl: String, tokenProvider: () -> String?): ApiService {
    val authInterceptor = Interceptor { chain ->
      val token = tokenProvider()
      val request = if (token.isNullOrBlank()) {
        chain.request()
      } else {
        chain.request().newBuilder()
          .addHeader("Authorization", "Bearer $token")
          .build()
      }
      chain.proceed(request)
    }

    val logging = HttpLoggingInterceptor().apply {
      level = HttpLoggingInterceptor.Level.BODY
    }

    val client = OkHttpClient.Builder()
      .connectTimeout(15, TimeUnit.SECONDS)
      .readTimeout(30, TimeUnit.SECONDS)
      .writeTimeout(30, TimeUnit.SECONDS)
      .addInterceptor(authInterceptor)
      .addInterceptor(logging)
      .build()

    val normalized = if (baseUrl.endsWith("/")) baseUrl else "$baseUrl/"
    return Retrofit.Builder()
      .baseUrl(normalized)
      .client(client)
      .addConverterFactory(GsonConverterFactory.create())
      .build()
      .create(ApiService::class.java)
  }
}
