plugins { id("com.android.application") }

android {
    namespace = "za.co.jegauto.pricecheck"
    compileSdk = 35
    defaultConfig {
        applicationId = "za.co.jegauto.pricecheck"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }
    signingConfigs {
        create("release") {
            // keystore kept outside the repo; see README
            val ks = System.getenv("JEG_KEYSTORE")
            if (ks != null) {
                storeFile = file(ks)
                storePassword = System.getenv("JEG_KEYSTORE_PASS")
                keyAlias = "jeg"
                keyPassword = System.getenv("JEG_KEYSTORE_PASS")
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            if (System.getenv("JEG_KEYSTORE") != null) signingConfig = signingConfigs.getByName("release")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies { implementation("androidx.webkit:webkit:1.12.1") }
