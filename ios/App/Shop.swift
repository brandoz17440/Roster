import StoreKit

/// The one purchase: Vigilia Plus. Apple keeps the record; this asks for it, and keeps the last answer for when the phone is offline.
@MainActor
final class Shop {
    static let shared = Shop()
    static let id = "io.github.brandoz17440.vigilia.plus"
    private(set) var plus = UserDefaults.standard.bool(forKey: "plus")
    var changed: ((Bool) -> Void)?
    private var product: Product?
    private var watcher: Task<Void, Never>?

    /// Start watching for purchases approved later, made on another device, or refunded.
    func start() {
        guard watcher == nil else { return }
        watcher = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let t) = result { await t.finish() }
                await self?.refresh()
            }
        }
        Task { await refresh() }
    }
    func refresh() async {
        #if DEBUG
        if TestSetup.plus { if !plus { plus = true; changed?(true) }; return }
        #endif
        var owned = false
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result, t.productID == Self.id, t.revocationDate == nil { owned = true }
        }
        guard owned != plus else { return }
        plus = owned
        UserDefaults.standard.set(owned, forKey: "plus")
        changed?(owned)
    }
    private func find() async -> Product? {
        if product == nil { product = try? await Product.products(for: [Self.id]).first }
        return product
    }
    func price() async -> String { await find()?.displayPrice ?? "" }

    func buy() async -> String {
        guard let p = await find() else { return "error" }
        do {
            switch try await p.purchase() {
            case .success(.verified(let t)):
                await t.finish()
                await refresh()
                return plus ? "ok" : "error"
            case .success(.unverified): return "error"
            case .userCancelled: return "cancelled"
            case .pending: return "pending"
            @unknown default: return "error"
            }
        } catch StoreKitError.userCancelled { return "cancelled" } catch { return "error" }
    }
    func restore() async -> String {
        await refresh()
        if plus { return "ok" }
        do { try await AppStore.sync() } catch StoreKitError.userCancelled { return "cancelled" } catch { return "error" }
        await refresh()
        return plus ? "ok" : "none"
    }
}
