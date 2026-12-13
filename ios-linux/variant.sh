# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Pixel Pizza har bara en variant.
#   . ios-linux/variant.sh [pixelpizza]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-pixelpizza}
case "$VARIANT" in
  pixelpizza) APPNAMN=PixelPizza; BUNDLE=io.eightbitcat.pixelpizza; APPID=6846673422; NAMN="Pixel Pizza"; SCHEMA=pixelpizza ;;
  *) echo "okänd variant «$VARIANT» (pixelpizza)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
