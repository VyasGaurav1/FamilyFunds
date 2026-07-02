& "C:\Program Files\Java\jdk-11\bin\keytool.exe" -genkeypair -v -keystore familyfunds-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias familyfunds -dname "CN=FamilyFunds, OU=Eng, O=FamilyFunds, L=City, S=State, C=US" -storepass "familyfunds123" -keypass "familyfunds123"

Set-Content -Path key.properties -Value @"
storeFile=familyfunds-release.jks
storePassword=familyfunds123
keyAlias=familyfunds
keyPassword=familyfunds123
"@
