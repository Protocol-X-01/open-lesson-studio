import com.android.aapt.Resources.XmlElement;
import com.android.aapt.Resources.XmlNode;
import java.util.zip.ZipFile;

// Exercise the compiled manifest guard with in-memory variations of a real bundle.
class TestOfflinePermissions {
    static void reject(XmlElement.Builder manifest, String expected) {
        try {
            CheckBackup.permissions(manifest.build());
            throw new AssertionError("Accepted " + expected);
        } catch (IllegalArgumentException ex) {
            if (!ex.getMessage().contains(expected)) throw ex;
        }
    }

    public static void main(String[] args) throws Exception {
        XmlElement manifest;
        try (var file = new ZipFile(args[0])) {
            manifest = XmlNode.parseFrom(CheckBackup.read(file, "base/manifest/AndroidManifest.xml")).getElement();
        }
        CheckBackup.permissions(manifest);
        int request = -1, declaration = -1;
        for (int i = 0; i < manifest.getChildCount(); i++) {
            String tag = manifest.getChild(i).getElement().getName();
            if (tag.equals("uses-permission")) request = i;
            if (tag.equals("permission")) declaration = i;
        }
        if (request < 0 || declaration < 0) throw new AssertionError("Expected receiver permission fixture");
        for (String tag : new String[]{"uses-permission", "uses-permission-sdk-23", "permission"}) {
            var copy = manifest.toBuilder();
            var extra = copy.addChildBuilder().getElementBuilder().setName(tag);
            extra.addAttributeBuilder().setName("name").setNamespaceUri(CheckBackup.ANDROID)
                .setValue("android.permission.CAMERA");
            reject(copy, "Unexpected offline permission android.permission.CAMERA");
        }
        reject(manifest.toBuilder().removeChild(declaration), "Missing receiver permission declaration");
        var weak = manifest.toBuilder();
        for (var attr : weak.getChildBuilder(declaration).getElementBuilder().getAttributeBuilderList()) {
            if (attr.getName().equals("protectionLevel")) attr.getCompiledItemBuilder().getPrimBuilder().setIntDecimalValue(0);
        }
        reject(weak, "signature-only");
        reject(manifest.toBuilder().addChild(manifest.getChild(request)), "Unexpected receiver request");
        System.out.println("Original permission accepted and six altered manifests rejected");
    }
}
