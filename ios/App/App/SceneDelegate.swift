import UIKit

// No URL handling here. SwiftUI owns the window, and a scene delegate that implements
// scene(_:openURLContexts:) would take URL delivery away from App.swift's .onOpenURL.
// This exists so per-scene UIKit APIs that SwiftUI does not surface have somewhere to go.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    // Scorciatoia dall'icona con l'app già aperta (ad app chiusa la legge AppDelegate).
    func windowScene(
        _ windowScene: UIWindowScene,
        performActionFor shortcutItem: UIApplicationShortcutItem,
        completionHandler: @escaping (Bool) -> Void
    ) {
        AppViewController.attuale?.apri(vista: shortcutItem.type)
        completionHandler(AppViewController.attuale != nil)
    }
}
