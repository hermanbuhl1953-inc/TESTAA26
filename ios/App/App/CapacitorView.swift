import SwiftUI
import Capacitor

// Scorciatoia dall'icona (UIApplicationShortcutItems in Info.plist): apre l'app su ?vista=…, come nel sito.
// I nomi sconosciuti li scarta l'app.
final class AppViewController: CAPBridgeViewController {
    static weak var attuale: AppViewController?
    // Scorciatoia toccata ad app chiusa: si apre appena la pagina web è pronta.
    static var vistaInAttesa: String?

    override func viewDidLoad() {
        super.viewDidLoad()
        Self.attuale = self
        if let vista = Self.vistaInAttesa {
            Self.vistaInAttesa = nil
            apri(vista: vista)
        }
    }

    func apri(vista: String) {
        guard let base = bridge?.config.appStartServerURL,
              var pagina = URLComponents(url: base, resolvingAgainstBaseURL: false) else { return }
        pagina.queryItems = [URLQueryItem(name: "vista", value: vista)]
        if let url = pagina.url { _ = webView?.load(URLRequest(url: url)) }
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        AppViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
