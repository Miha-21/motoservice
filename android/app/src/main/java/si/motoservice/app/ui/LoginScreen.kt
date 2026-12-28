package si.motoservice.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import java.io.IOException
import kotlinx.coroutines.launch
import retrofit2.HttpException
import si.motoservice.app.data.LoginRequest
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.TokenStore

class LoginViewModel(private val api: MotoApi, private val store: TokenStore) : ViewModel() {
    var email by mutableStateOf("")
    var password by mutableStateOf("")
    var loading by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
        private set

    fun login() {
        viewModelScope.launch {
            loading = true
            error = null
            try {
                store.save(api.login(LoginRequest(email.trim(), password)))
                password = ""
            } catch (e: HttpException) {
                error = if (e.code() == 401) "Napačen e-naslov ali geslo."
                else "Napaka strežnika (${e.code()})."
            } catch (e: IOException) {
                error = "Ni povezave s strežnikom."
            } finally {
                loading = false
            }
        }
    }
}

@Composable
fun LoginScreen(api: MotoApi, store: TokenStore, modifier: Modifier = Modifier) {
    val vm = viewModel { LoginViewModel(api, store) }

    Column(
        modifier = modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp, androidx.compose.ui.Alignment.CenterVertically),
    ) {
        Text("MotoService", style = MaterialTheme.typography.headlineMedium)
        OutlinedTextField(
            value = vm.email,
            onValueChange = { vm.email = it },
            label = { Text("E-naslov") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = vm.password,
            onValueChange = { vm.password = it },
            label = { Text("Geslo") },
            singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            modifier = Modifier.fillMaxWidth(),
        )
        vm.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        Button(
            onClick = vm::login,
            enabled = !vm.loading && vm.email.isNotBlank() && vm.password.isNotEmpty(),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(if (vm.loading) "Prijavljam…" else "Prijava")
        }
    }
}