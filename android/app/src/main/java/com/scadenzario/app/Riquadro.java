package com.scadenzario.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// Widget della schermata Home: messo da parte, versamento del mese, prossima spesa e «+ Spesa».
// I calcoli li fa l'app; qui si sceglie solo cosa vale ancora oggi.
public class Riquadro extends AppWidgetProvider {

    private static final String ARCHIVIO = "riquadro";

    static void salva(Context context, String dati) {
        context.getSharedPreferences(ARCHIVIO, Context.MODE_PRIVATE).edit().putString("dati", dati).apply();
        AppWidgetManager gestore = AppWidgetManager.getInstance(context);
        int[] ids = gestore.getAppWidgetIds(new ComponentName(context, Riquadro.class));
        if (ids.length > 0) gestore.updateAppWidget(ids, disegna(context));
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager gestore, int[] ids) {
        gestore.updateAppWidget(ids, disegna(context));
    }

    private static RemoteViews disegna(Context context) {
        JSONObject dati;
        try {
            dati = new JSONObject(context.getSharedPreferences(ARCHIVIO, Context.MODE_PRIVATE).getString("dati", "{}"));
        } catch (JSONException e) {
            dati = new JSONObject();
        }
        String oggi = LocalDate.now().toString();
        String totale = dati.optString("totale");
        boolean stessoMese = oggi.startsWith(dati.optString("mese", "-"));

        RemoteViews vista = new RemoteViews(context.getPackageName(), R.layout.riquadro);
        vista.setTextViewText(R.id.riquadro_totale, totale.isEmpty() ? context.getString(R.string.app_name) : totale);
        mostra(vista, R.id.riquadro_mese, totale.isEmpty() || !stessoMese ? context.getString(R.string.riquadro_apri) : dati.optString("versa"));
        mostra(vista, R.id.riquadro_prossima, prossima(dati.optJSONArray("prossime"), oggi));
        vista.setOnClickPendingIntent(R.id.riquadro, apri(context, null));
        vista.setOnClickPendingIntent(R.id.riquadro_spesa, apri(context, "registra"));
        return vista;
    }

    private static String prossima(JSONArray prossime, String oggi) {
        for (int i = 0; prossime != null && i < prossime.length(); i++) {
            JSONObject spesa = prossime.optJSONObject(i);
            if (spesa != null && spesa.optString("data").compareTo(oggi) >= 0) return spesa.optString("testo");
        }
        return "";
    }

    private static void mostra(RemoteViews vista, int id, String testo) {
        vista.setTextViewText(id, testo);
        vista.setViewVisibility(id, testo.isEmpty() ? View.GONE : View.VISIBLE);
    }

    // Senza pagina riporta l'app com'era; con una pagina usa lo stesso indirizzo delle scorciatoie dall'icona.
    private static PendingIntent apri(Context context, String pagina) {
        Intent intent = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (pagina != null) intent.setAction(Intent.ACTION_VIEW).setData(Uri.parse("scadenzario://" + pagina));
        return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
