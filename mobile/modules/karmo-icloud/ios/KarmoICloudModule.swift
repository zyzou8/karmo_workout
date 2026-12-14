import CloudKit
import ExpoModulesCore

/// Stores the app's data as one record in the user's *private* CloudKit database, so it follows
/// them to every device signed in to the same iCloud account. Nobody else (including us) can read it.
public class KarmoICloudModule: Module {
  private static let containerId = "iCloud.com.karmo.workout"
  private static let recordType = "KarmoData"
  private lazy var container = CKContainer(identifier: Self.containerId)
  private var database: CKDatabase { container.privateCloudDatabase }
  private let recordID = CKRecord.ID(recordName: "main")

  public func definition() -> ModuleDefinition {
    Name("KarmoICloud")

    /// "available" when the phone is signed in to iCloud and iCloud is allowed for this app.
    AsyncFunction("accountStatus") { () async -> String in
      do {
        switch try await self.container.accountStatus() {
        case .available: return "available"
        case .noAccount: return "noAccount"
        case .restricted: return "restricted"
        case .temporarilyUnavailable: return "temporarilyUnavailable"
        default: return "unknown"
        }
      } catch {
        return "unknown"
      }
    }

    /// The saved JSON, or nil if nothing has been saved to this iCloud account yet.
    AsyncFunction("load") { () async throws -> String? in
      do {
        let record = try await self.database.record(for: self.recordID)
        guard let asset = record["payload"] as? CKAsset, let url = asset.fileURL else { return nil }
        return try String(contentsOf: url, encoding: .utf8)
      } catch let error as CKError where error.code == .unknownItem {
        return nil
      }
    }

    /// Replace the saved JSON (last write wins).
    AsyncFunction("save") { (json: String) async throws in
      let file = FileManager.default.temporaryDirectory.appendingPathComponent("karmo-\(UUID().uuidString).json")
      try json.write(to: file, atomically: true, encoding: .utf8)
      defer { try? FileManager.default.removeItem(at: file) }

      let record = CKRecord(recordType: Self.recordType, recordID: self.recordID)
      record["payload"] = CKAsset(fileURL: file)
      record["updatedAt"] = Date()
      // .allKeys overwrites the existing record without a change-tag check.
      let (saved, _) = try await self.database.modifyRecords(saving: [record], deleting: [], savePolicy: .allKeys)
      if let result = saved[self.recordID] { _ = try result.get() }
    }

    /// Delete everything this app saved in the user's iCloud.
    AsyncFunction("remove") { () async throws in
      do {
        _ = try await self.database.deleteRecord(withID: self.recordID)
      } catch let error as CKError where error.code == .unknownItem {
        // Already gone.
      }
    }
  }
}
