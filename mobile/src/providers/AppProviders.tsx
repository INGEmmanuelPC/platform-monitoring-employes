import {
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Archivo_700Bold } from "@expo-google-fonts/archivo/700Bold";
import { IBMPlexSans_400Regular } from "@expo-google-fonts/ibm-plex-sans/400Regular";
import { IBMPlexSans_600SemiBold } from "@expo-google-fonts/ibm-plex-sans/600SemiBold";
import { useFonts } from "expo-font";
import { SQLiteProvider } from "expo-sqlite";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { PropsWithChildren, Suspense, useLayoutEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Platform } from "react-native";
import "react-native-reanimated";

import { initializeDatabase, NOMBRE_BASE_DATOS } from "@/src/data/database";
import { AuthProvider } from "@/src/session/AuthProvider";
import { ConsentimientoProvider } from "@/src/session/ConsentimientoProvider";
import { RouteGuard } from "@/src/session/RouteGuard";
import { AppAlertProvider } from "@/components/AppAlert";

import "@/global.css";

SplashScreen.preventAutoHideAsync();

export function AppProviders({ children }: PropsWithChildren) {
  const [fontsLoaded, fontsError] = useFonts({
    Archivo_700Bold,
    IBMPlexSans_400Regular,
    IBMPlexSans_600SemiBold,
  });

  useLayoutEffect(() => {
    if (fontsLoaded || fontsError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontsError]);

  const contentReady = fontsLoaded || fontsError;
  if (!contentReady && Platform.OS !== "web") {
    return null;
  }

  return <AppProviderTree>{contentReady ? children : null}</AppProviderTree>;
}

function AppProviderTree({ children }: PropsWithChildren) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppAlertProvider>
        <AuthProvider>
          <ConsentimientoProvider>
            <Suspense fallback={null}>
              <SQLiteProvider
                databaseName={NOMBRE_BASE_DATOS}
                onInit={initializeDatabase}
                useSuspense={Platform.OS === "web" && typeof window !== "undefined"}
              >
                <ThemeProvider value={DefaultTheme}>
                  <RouteGuard>
                    {children}
                  </RouteGuard>
                  <StatusBar style="dark" />
                </ThemeProvider>
              </SQLiteProvider>
            </Suspense>
          </ConsentimientoProvider>
        </AuthProvider>
      </AppAlertProvider>
    </GestureHandlerRootView>
  );
}