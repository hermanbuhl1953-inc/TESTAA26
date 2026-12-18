package com.scadenzario.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RiquadroPlugin.class); // prima di super: lì Capacitor carica i plugin
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    // Scorciatoia dall'icona (res/xml/shortcuts.xml): apre l'app su ?vista=…, come le scorciatoie del sito.
    // Capacitor chiama questo metodo anche all'avvio. I nomi sconosciuti li scarta l'app.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri dati = intent.getData();
        if (getBridge() == null || dati == null || !"scadenzario".equals(dati.getScheme()) || dati.getHost() == null) return;
        Uri pagina = Uri.parse(getBridge().getAppUrl()).buildUpon().path("/").appendQueryParameter("vista", dati.getHost()).build();
        getBridge().getWebView().loadUrl(pagina.toString());
    }
}
