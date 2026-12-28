package si.motoservice.app.ui

import androidx.activity.compose.BackHandler
import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import si.motoservice.app.R
import si.motoservice.app.data.MotoApi
import si.motoservice.app.data.Motorcycle
import si.motoservice.app.data.Profile
import si.motoservice.app.data.TokenStore

private enum class Tab(val label: String, @DrawableRes val icon: Int, val forWorkshop: Boolean) {
    MOTORCYCLES("Motocikli", R.drawable.ic_moto, false),
    HISTORY("Zgodovina", R.drawable.ic_clock, false),
    COSTS("Stroški", R.drawable.ic_chart, false),
    CLIENTS("Stranke", R.drawable.ic_person, true),
    PROFILE("Profil", R.drawable.ic_person, false),
}

private sealed interface Page {
    data class Details(val motorcycle: Motorcycle) : Page
    data class Edit(val motorcycle: Motorcycle?) : Page
    data class Reading(val motorcycle: Motorcycle) : Page
    data class NewService(val motorcycleId: String?) : Page
}

/** Navigacija prijavljenega uporabnika: zavihki in zasloni nad njimi. */
@Composable
fun HomeScreen(api: MotoApi, store: TokenStore) {
    val scope = rememberCoroutineScope()
    val logout: () -> Unit = { scope.launch { store.clear() } }

    val load = rememberLoad(Unit) { api.me() }
    val profile = load.data
    if (profile == null) {
        Column(
            Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            LoadState(load)
            TextButton(onClick = logout) { Text("Odjava") }
        }
        return
    }
    Pages(api, profile, logout)
}

@Composable
private fun Pages(api: MotoApi, profile: Profile, logout: () -> Unit) {
    val isOwner = profile.role != "WORKSHOP"
    var tab by remember { mutableStateOf(if (isOwner) Tab.MOTORCYCLES else Tab.CLIENTS) }
    val stack = remember { mutableStateListOf<Page>() }
    fun open(page: Page) {
        stack.add(page)
    }
    fun back() {
        if (stack.isNotEmpty()) stack.removeAt(stack.lastIndex)
    }
    BackHandler(enabled = stack.isNotEmpty()) { back() }

    when (val page = stack.lastOrNull()) {
        is Page.Details -> MotorcycleDetailScreen(
            api,
            page.motorcycle,
            isOwner,
            onBack = ::back,
            onEdit = { open(Page.Edit(it)) },
            onAddReading = { open(Page.Reading(it)) },
            onAddService = { open(Page.NewService(page.motorcycle.id)) },
        )
        is Page.Edit -> MotorcycleFormScreen(api, page.motorcycle, ::back)
        is Page.Reading -> NewReadingScreen(api, page.motorcycle, ::back)
        is Page.NewService -> NewServiceScreen(api, isOwner, page.motorcycleId, ::back)
        null -> Scaffold(
            bottomBar = {
                NavigationBar {
                    val tabs = Tab.entries.filter {
                        if (isOwner) !it.forWorkshop else it.forWorkshop || it == Tab.PROFILE
                    }
                    tabs.forEach {
                        NavigationBarItem(
                            selected = tab == it,
                            onClick = { tab = it },
                            icon = { Icon(painterResource(it.icon), contentDescription = null) },
                            label = { Text(it.label) },
                        )
                    }
                }
            },
            floatingActionButton = {
                if (tab == Tab.MOTORCYCLES) {
                    ExtendedFloatingActionButton(
                        onClick = { open(Page.NewService(null)) },
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary,
                    ) {
                        Text("+  Nov servis", Modifier.padding(horizontal = 8.dp))
                    }
                }
            },
        ) { padding ->
            val modifier = Modifier.padding(padding)
            val details = { motorcycle: Motorcycle -> open(Page.Details(motorcycle)) }
            when (tab) {
                Tab.MOTORCYCLES -> MotorcyclesScreen(api, profile, details, { open(Page.Edit(null)) }, modifier)
                Tab.HISTORY -> HistoryScreen(api, modifier)
                Tab.COSTS -> CostsScreen(api, modifier)
                Tab.CLIENTS -> WorkshopScreen(api, profile, details, { open(Page.NewService(it.id)) }, modifier)
                Tab.PROFILE -> ProfileScreen(profile, logout, modifier)
            }
        }
    }
}
