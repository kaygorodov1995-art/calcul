import os
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent
PROJ = ROOT.parent
SDK = pathlib.Path(os.environ.get('ANDROID_HOME', r'D:\android\sdk'))
BT = SDK / 'build-tools' / '34.0.0'
JAR = SDK / 'platforms' / 'android-34' / 'android.jar'
JAVA = pathlib.Path(os.environ.get('JAVA_HOME', r'D:\android\jdk-17.0.21.1+2'))
OUT = ROOT / 'build'

WEB_FILES = [
    'index.html', 'style.css', 'app.js', 'fraction.js', 'complex.js',
    'manifest.json', 'sw.js',
    'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
]


def run(args):
    print('>', ' '.join(str(a) for a in args), flush=True)
    subprocess.run([str(a) for a in args], check=True)


def main():
    OUT.mkdir(exist_ok=True)
    dex = OUT / 'dex'
    dex.mkdir(exist_ok=True)
    classes = OUT / 'classes'
    gen = OUT / 'gen'

    run([BT / 'aapt2.exe', 'compile', '--dir', ROOT / 'res', '-o', OUT / 'res.zip'])
    run([BT / 'aapt2.exe', 'link', '-o', OUT / 'base.apk', '-I', JAR,
         '--manifest', ROOT / 'AndroidManifest.xml', '--java', gen,
         '--auto-add-overlay', OUT / 'res.zip'])

    sources = list((ROOT / 'src').rglob('*.java')) + list(gen.rglob('R.java'))
    run([JAVA / 'bin' / 'javac.exe', '-source', '8', '-target', '8',
         '-classpath', JAR, '-d', classes, *sources])

    run([BT / 'd8.bat', '--release', '--lib', JAR, '--output', dex,
         *classes.rglob('*.class')])

    with zipfile.ZipFile(OUT / 'unsigned.apk', 'w') as z:
        with zipfile.ZipFile(OUT / 'base.apk') as base:
            for item in base.infolist():
                data = base.read(item.filename)
                if item.filename == 'resources.arsc':
                    z.writestr(item.filename, data, compress_type=zipfile.ZIP_STORED)
                else:
                    z.writestr(item, data)
        z.write(dex / 'classes.dex', 'classes.dex')
        for name in WEB_FILES:
            z.write(PROJ / name, 'assets/' + name)

    run([BT / 'zipalign.exe', '-f', '4', OUT / 'unsigned.apk', OUT / 'aligned.apk'])

    ks = OUT / 'debug.keystore'
    if not ks.exists():
        run([JAVA / 'bin' / 'keytool.exe', '-genkeypair', '-keystore', ks,
             '-alias', 'androiddebugkey', '-storepass', 'android', '-keypass', 'android',
             '-dname', 'CN=Android Debug,O=Android,C=US',
             '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000'])

    apk = PROJ / 'calcul.apk'
    run([BT / 'apksigner.bat', 'sign', '--ks', ks, '--ks-pass', 'pass:android',
         '--out', apk, OUT / 'aligned.apk'])
    run([BT / 'apksigner.bat', 'verify', apk])
    print('APK ready:', apk)


if __name__ == '__main__':
    sys.exit(main())