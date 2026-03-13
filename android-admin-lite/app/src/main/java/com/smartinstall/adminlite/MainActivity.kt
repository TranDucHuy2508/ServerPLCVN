package com.smartinstall.adminlite

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.smartinstall.adminlite.data.AdminRepository
import com.smartinstall.adminlite.data.SessionStore
import com.smartinstall.adminlite.model.DownloadRequestDto
import com.smartinstall.adminlite.ui.AdminViewModel

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()

    val sessionStore = SessionStore(applicationContext)
    val repository = AdminRepository(sessionStore)

    setContent {
      MaterialTheme {
        val vm: AdminViewModel = viewModel(
          factory = AdminViewModel.Factory(sessionStore, repository)
        )
        AdminApp(vm)
      }
    }
  }
}

@Composable
fun AdminApp(vm: AdminViewModel) {
  val ui by vm.ui.collectAsStateWithLifecycle()
  val snackbarHost = remember { SnackbarHostState() }

  LaunchedEffect(ui.error, ui.message) {
    ui.error?.let { snackbarHost.showSnackbar(it) }
    ui.message?.let { snackbarHost.showSnackbar(it) }
  }

  Scaffold(
    snackbarHost = { SnackbarHost(hostState = snackbarHost) },
    topBar = {
      TopAppBar(
        title = { Text("Installer Admin Lite") }
      )
    }
  ) { inner ->
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(inner)
        .padding(12.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
      if (!ui.loggedIn) {
        LoginPanel(
          baseUrl = ui.baseUrl,
          username = ui.loginUsername,
          password = ui.loginPassword,
          loading = ui.loading,
          onBaseUrlChange = vm::onBaseUrlChange,
          onUsernameChange = vm::onLoginUsernameChange,
          onPasswordChange = vm::onLoginPasswordChange,
          onSaveServer = vm::saveServerConfig,
          onLogin = vm::login
        )
      } else {
        RequestApprovalPanel(
          username = ui.username,
          role = ui.role,
          loading = ui.loading,
          requests = ui.requests,
          filterStatus = ui.filterStatus,
          onRefresh = vm::loadRequests,
          onStatusChange = vm::onFilterStatusChange,
          onApprove = vm::approve,
          onReject = vm::reject,
          onLogout = vm::logout
        )
      }
    }
  }
}

@Composable
private fun LoginPanel(
  baseUrl: String,
  username: String,
  password: String,
  loading: Boolean,
  onBaseUrlChange: (String) -> Unit,
  onUsernameChange: (String) -> Unit,
  onPasswordChange: (String) -> Unit,
  onSaveServer: () -> Unit,
  onLogin: () -> Unit
) {
  Card(modifier = Modifier.fillMaxWidth()) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
      Text("Dang nhap de duyet yeu cau tai", fontWeight = FontWeight.Bold)
      OutlinedTextField(
        value = baseUrl,
        onValueChange = onBaseUrlChange,
        label = { Text("Server URL") },
        modifier = Modifier.fillMaxWidth(),
        singleLine = true
      )
      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(onClick = onSaveServer) { Text("Luu URL") }
      }
      OutlinedTextField(
        value = username,
        onValueChange = onUsernameChange,
        label = { Text("Username") },
        modifier = Modifier.fillMaxWidth(),
        singleLine = true
      )
      OutlinedTextField(
        value = password,
        onValueChange = onPasswordChange,
        label = { Text("Password") },
        modifier = Modifier.fillMaxWidth(),
        singleLine = true
      )
      Button(
        onClick = onLogin,
        enabled = !loading,
        modifier = Modifier.fillMaxWidth()
      ) {
        Text("Dang nhap")
      }
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RequestApprovalPanel(
  username: String,
  role: String,
  loading: Boolean,
  requests: List<DownloadRequestDto>,
  filterStatus: String,
  onRefresh: () -> Unit,
  onStatusChange: (String) -> Unit,
  onApprove: (Long, String?, Int) -> Unit,
  onReject: (Long, String) -> Unit,
  onLogout: () -> Unit
) {
  val statuses = listOf("PENDING", "APPROVED", "REJECTED", "ALL")
  var expanded by remember { mutableStateOf(false) }

  Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically
  ) {
    Column {
      Text("Xin chao $username", fontWeight = FontWeight.Bold)
      Text("Role: $role")
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
      Button(onClick = onRefresh, enabled = !loading) { Text("Tai lai") }
      TextButton(onClick = onLogout) { Text("Dang xuat") }
    }
  }

  ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
    OutlinedTextField(
      value = filterStatus,
      onValueChange = {},
      readOnly = true,
      label = { Text("Loc trang thai") },
      trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
      modifier = Modifier.menuAnchor().fillMaxWidth()
    )
    ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
      statuses.forEach { status ->
        DropdownMenuItem(
          text = { Text(status) },
          onClick = {
            expanded = false
            onStatusChange(status)
          }
        )
      }
    }
  }

  if (loading) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.Center
    ) {
      CircularProgressIndicator()
    }
  }

  LazyColumn(
    modifier = Modifier.fillMaxSize(),
    contentPadding = PaddingValues(bottom = 12.dp),
    verticalArrangement = Arrangement.spacedBy(8.dp)
  ) {
    items(requests, key = { it.RequestId }) { req ->
      RequestItemCard(
        req = req,
        onApprove = onApprove,
        onReject = onReject
      )
    }
  }
}

@Composable
private fun RequestItemCard(
  req: DownloadRequestDto,
  onApprove: (Long, String?, Int) -> Unit,
  onReject: (Long, String) -> Unit
) {
  var showApprove by rememberSaveable { mutableStateOf(false) }
  var showReject by rememberSaveable { mutableStateOf(false) }

  Card(modifier = Modifier.fillMaxWidth()) {
    Column(
      modifier = Modifier.padding(12.dp),
      verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
      Text("#${req.RequestId} - ${req.SoftwareId ?: "-"}", fontWeight = FontWeight.Bold)
      Text("User: ${req.Username ?: "-"}")
      Text("File: ${req.FileName ?: "-"}")
      Text("Status: ${req.Status ?: "-"}")
      Text("RequestedAt: ${req.RequestedAt ?: "-"}")
      if (!req.ReviewNote.isNullOrBlank()) {
        Text("Note: ${req.ReviewNote}")
      }

      if (req.Status.equals("PENDING", ignoreCase = true)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          Button(onClick = { showApprove = true }) { Text("Duyet") }
          Button(onClick = { showReject = true }) { Text("Tu choi") }
        }
      } else {
        Text(
          text = "Da xu ly boi ${req.ReviewedBy ?: "-"}",
          color = Color.Gray
        )
      }
    }
  }

  if (showApprove) {
    ApproveDialog(
      requestId = req.RequestId,
      onDismiss = { showApprove = false },
      onConfirm = { note, expires ->
        showApprove = false
        onApprove(req.RequestId, note, expires)
      }
    )
  }

  if (showReject) {
    RejectDialog(
      requestId = req.RequestId,
      onDismiss = { showReject = false },
      onConfirm = { note ->
        showReject = false
        onReject(req.RequestId, note)
      }
    )
  }
}

@Composable
private fun ApproveDialog(
  requestId: Long,
  onDismiss: () -> Unit,
  onConfirm: (String?, Int) -> Unit
) {
  var note by rememberSaveable { mutableStateOf("") }
  var expiry by rememberSaveable { mutableStateOf("60") }

  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text("Duyet request #$requestId") },
    text = {
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
          value = note,
          onValueChange = { note = it },
          label = { Text("Ghi chu (optional)") },
          modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
          value = expiry,
          onValueChange = { expiry = it.filter { c -> c.isDigit() } },
          label = { Text("Het han (phut)") },
          modifier = Modifier.fillMaxWidth()
        )
      }
    },
    confirmButton = {
      Button(
        onClick = { onConfirm(note.ifBlank { null }, expiry.toIntOrNull() ?: 60) }
      ) { Text("Xac nhan") }
    },
    dismissButton = {
      TextButton(onClick = onDismiss) { Text("Huy") }
    }
  )
}

@Composable
private fun RejectDialog(
  requestId: Long,
  onDismiss: () -> Unit,
  onConfirm: (String) -> Unit
) {
  var note by rememberSaveable { mutableStateOf("") }

  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text("Tu choi request #$requestId") },
    text = {
      OutlinedTextField(
        value = note,
        onValueChange = { note = it },
        label = { Text("Ly do tu choi") },
        modifier = Modifier.fillMaxWidth()
      )
    },
    confirmButton = {
      Button(
        onClick = { onConfirm(note) },
        enabled = note.isNotBlank()
      ) { Text("Tu choi") }
    },
    dismissButton = {
      TextButton(onClick = onDismiss) { Text("Huy") }
    }
  )
}
