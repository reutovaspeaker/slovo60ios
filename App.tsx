import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StoreProvider, useStore } from './src/store';
import { CloudProvider } from './src/cloud';
import { CloudScreen } from './src/screens/Cloud';
import { HomeScreen, RecordsScreen, SettingsScreen, TrainersScreen, UtilsScreen } from './src/screens/Menus';
import { AbbrScreen, Slovo60Screen, SvyazScreen } from './src/screens/games/TapGame';
import { EmoScreen, PodvohScreen, PorozhScreen, RoleScreen, ThesisScreen, VoprosScreen } from './src/screens/games/AnswerGame';
import { MyDayScreen } from './src/screens/games/MyDay';
import { TwisterScreen } from './src/screens/games/Twister';
import { TeleCardScreen, TeleListScreen, TeleReadScreen } from './src/screens/games/Tele';
import { BreathScreen } from './src/screens/utils/Breath';
import { ArticScreen } from './src/screens/utils/Artic';
import { TimerScreen } from './src/screens/utils/Timer';
import { FONT } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Stack = createNativeStackNavigator();

const SCREENS: Record<string, React.ComponentType<any>> = {
  Home: HomeScreen,
  Trainers: TrainersScreen,
  Utils: UtilsScreen,
  Records: RecordsScreen,
  Settings: SettingsScreen,
  Cloud: CloudScreen,
  Slovo60: Slovo60Screen,
  Abbr: AbbrScreen,
  Porozh: PorozhScreen,
  Twister: TwisterScreen,
  Svyaz: SvyazScreen,
  MyDay: MyDayScreen,
  Vopros: VoprosScreen,
  Thesis: ThesisScreen,
  Emo: EmoScreen,
  Role: RoleScreen,
  Podvoh: PodvohScreen,
  TeleList: TeleListScreen,
  TeleCard: TeleCardScreen,
  TeleRead: TeleReadScreen,
  Breath: BreathScreen,
  Artic: ArticScreen,
  Timer: TimerScreen,
};

function Root() {
  const { ready, colors } = useStore();
  const [fonts] = useFonts({
    [FONT.regular]: require('./assets/fonts/ProbaPro-Regular.ttf'),
    [FONT.medium]: require('./assets/fonts/ProbaPro-Medium.ttf'),
    [FONT.bold]: require('./assets/fonts/ProbaPro-Bold.ttf'),
  });
  const loaded = ready && fonts;
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#101010' }} />;

  const base = colors.dark ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer theme={{ ...base, colors: { ...base.colors, background: colors.bg, card: colors.bg, text: colors.text, primary: colors.gold } }}>
      <StatusBar style={colors.dark ? 'light' : 'dark'} />
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.bg } }}>
        {Object.entries(SCREENS).map(([name, C]) => (
          <Stack.Screen key={name} name={name} component={C} />
        ))}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <CloudProvider>
          <Root />
        </CloudProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
