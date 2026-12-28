import CoreImage
import Foundation
import AppKit
let a = CommandLine.arguments, ctx = CIContext()
if a[1] == "make" {
  let f = CIFilter(name: "CIQRCodeGenerator")!
  f.setValue(a[2].data(using: .isoLatin1), forKey: "inputMessage"); f.setValue("H", forKey: "inputCorrectionLevel")
  let im = f.outputImage!, w = Int(im.extent.width)
  let cg = ctx.createCGImage(im, from: im.extent)!
  let r = NSBitmapImageRep(cgImage: cg)
  for y in 0..<w { print((0..<w).map { r.colorAt(x: $0, y: y)!.usingColorSpace(.deviceRGB)!.redComponent < 0.5 ? "1" : "0" }.joined()) }
} else {
  let det = CIDetector(ofType: CIDetectorTypeQRCode, context: ctx, options: [CIDetectorAccuracy: CIDetectorAccuracyHigh])!
  for p in a[2...] { let im = CIImage(contentsOf: URL(fileURLWithPath: p))!
    let m = det.features(in: im).compactMap { ($0 as? CIQRCodeFeature)?.messageString }
    print((p as NSString).lastPathComponent, m.isEmpty ? "NOT READ" : m[0]) }
}
