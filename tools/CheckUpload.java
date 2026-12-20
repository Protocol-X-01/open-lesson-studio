import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.Map;
import java.util.jar.JarFile;

// Read-only. Pin the upload certificate from a separate trusted record and
// compare every payload with a reviewed, independently reproduced bundle.
class CheckUpload {
    static String digest(InputStream input) throws Exception {
        try (input) {
            var md = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[65536];
            int n;
            while ((n = input.read(buffer)) != -1) md.update(buffer, 0, n);
            return HexFormat.of().formatHex(md.digest());
        }
    }

    static void require(boolean valid, String message) {
        if (!valid) throw new IllegalArgumentException(message);
    }

    static Map<String,String> contents(Path path, String pin) throws Exception {
        var hashes = new HashMap<String,String>();
        var names = new HashSet<String>();
        try (var jar = new JarFile(path.toFile(), pin != null)) {
            var entries = jar.entries();
            while (entries.hasMoreElements()) {
                var entry = entries.nextElement();
                String name = entry.getName();
                require(names.add(name), "Duplicate entry " + name);
                require(!entry.isDirectory(), "Unexpected directory entry " + name);
                if (pin != null && name.matches("META-INF/(MANIFEST[.]MF|[A-Za-z0-9_-]{1,8}[.](SF|RSA|DSA|EC))")) continue;
                // JarFile only validates the signature when the entire entry is consumed.
                hashes.put(name, digest(jar.getInputStream(entry)));
                if (pin == null) continue;
                var signers = entry.getCodeSigners();
                require(signers != null && signers.length == 1, "Expected one signer for " + name);
                var leaf = (X509Certificate) signers[0].getSignerCertPath().getCertificates().get(0);
                var actual = MessageDigest.getInstance("SHA-256").digest(leaf.getEncoded());
                require(pin.equals(HexFormat.of().formatHex(actual)), "Unexpected upload certificate");
                leaf.checkValidity();
            }
        }
        require(hashes.containsKey("base/manifest/AndroidManifest.xml") && hashes.containsKey("BundleConfig.pb"),
                "Missing bundle files");
        return hashes;
    }

    public static void main(String[] args) throws Exception {
        require(args.length == 4, "Expected unsigned.aab signed.aab reference_sha256 upload_certificate_sha256");
        Path unsigned = Path.of(args[0]), signed = Path.of(args[1]);
        String pin = args[3].replace(":", "").toLowerCase(java.util.Locale.ROOT);
        require(pin.matches("[0-9a-f]{64}"), "Expected upload certificate SHA-256");
        require(digest(Files.newInputStream(unsigned)).equalsIgnoreCase(args[2]), "Unexpected reference hash");
        String hash = digest(Files.newInputStream(signed));
        var expected = contents(unsigned, null);
        var actual = contents(signed, pin);
        require(expected.equals(actual), "Payload differs from the reviewed unsigned build");
        require(digest(Files.newInputStream(unsigned)).equalsIgnoreCase(args[2]) &&
                digest(Files.newInputStream(signed)).equals(hash), "Input changed during inspection");
        System.out.printf("Verified %d payloads%nSigned AAB SHA-256 %s%nUpload certificate SHA-256 %s%n",
                          actual.size(), hash, pin);
    }
}
