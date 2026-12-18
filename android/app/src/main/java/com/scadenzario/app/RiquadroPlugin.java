package com.scadenzario.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Riceve dall'app i testi del widget (datiRiquadro in promemoria.js), già pronti da mostrare.
@CapacitorPlugin(name = "Riquadro")
public class RiquadroPlugin extends Plugin {

    @PluginMethod
    public void aggiorna(PluginCall call) {
        Riquadro.salva(getContext(), call.getData().toString());
        call.resolve();
    }
}
