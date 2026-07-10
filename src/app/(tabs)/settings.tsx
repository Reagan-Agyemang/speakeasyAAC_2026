import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { lightTheme, darkTheme } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../../context/UserContext';
import { useSettings } from '../../context/SettingsContext';
import { useRouter } from 'expo-router';
import { SpeechService } from '../../services/speech.service';
import Slider from '@react-native-community/slider';
import { SupportedLanguage } from '../../services/translation/types';
import { useTranslation } from 'react-i18next';

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  fr: 'Français',
  tw: 'Twi'
};

export default function SettingsScreen() {
  const { user, logout } = useUser();
  const { settings, updateSetting, kokoroState, kokoroProgress, downloadKokoro, deleteKokoro } = useSettings();
  const router = useRouter();
  const [isEngineDropdownOpen, setIsEngineDropdownOpen] = React.useState(false);
  const [isDisplayLangOpen, setIsDisplayLangOpen] = React.useState(false);
  const [isSpeechLangOpen, setIsSpeechLangOpen] = React.useState(false);
  const { t } = useTranslation();
  
  // Sync context settings with SpeechService so it uses them immediately
  useEffect(() => {
    SpeechService.setPreferences(settings.speed, settings.pitch, settings.vibration, settings.voiceGender, settings.speechLanguage);
  }, [settings.speed, settings.pitch, settings.vibration, settings.voiceGender, settings.speechLanguage]);

  const handleResetProfile = () => {
    Alert.alert(
      t('settings.profile.logout_title', { defaultValue: 'Log Out' }),
      t('settings.profile.logout_confirm', { defaultValue: 'Are you sure you want to log out?' }),
      [
        { text: t('common.no', { defaultValue: 'No' }), style: 'cancel' },
        { 
          text: t('common.yes', { defaultValue: 'Yes' }), 
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/register');
          }
        },
      ]
    );
  };

  const handleTestVoice = () => {
    SpeechService.speak('This is a test of your current voice settings.');
  };

  const theme = settings.highContrast ? darkTheme : lightTheme;
  const styles = getStyles(theme);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      
      {/* Header Section */}
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="settings" size={24} color="#FFF" />
        </View>
        <View>
          <Text style={styles.subtitle}>{t('settings.preferences')}</Text>
          <Text style={styles.title}>{t('settings.title')}</Text>
        </View>
      </View>

      {/* Profile Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('settings.profile.title')}</Text>
        
        <View style={styles.profileRow}>
          <View>
            <Text style={styles.profileName}>{user?.username || 'User'}</Text>
            <Text style={styles.profileGender}>{user?.gender ? t(`register.gender.${user.gender}`) : t('settings.profile.not_set')}</Text>
          </View>
          
          <TouchableOpacity style={styles.resetBtn} onPress={handleResetProfile}>
            <Ionicons name="log-out-outline" size={16} color="#E53935" style={{marginRight: 6}} />
            <Text style={styles.resetBtnText}>{t('settings.profile.logout')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Languages Card */}
      <View style={styles.card}>
        <View style={styles.languageSectionHeader}>
          <Text style={styles.label}>{t('settings.languages.display')}</Text>
          <View style={styles.pillBadge}>
            <Text style={styles.pillBadgeText}>{t('settings.languages.display_desc')}</Text>
          </View>
        </View>
        <TouchableOpacity 
          style={styles.selectInput} 
          activeOpacity={0.7}
          onPress={() => setIsDisplayLangOpen(!isDisplayLangOpen)}
        >
          <Text style={styles.selectText}>{LANGUAGE_NAMES[settings.displayLanguage]}</Text>
          <Ionicons name={isDisplayLangOpen ? "chevron-up" : "chevron-down"} size={20} color={theme.textSecondary} />
        </TouchableOpacity>
        {isDisplayLangOpen && (
          <View style={styles.dropdownContainer}>
            {(Object.keys(LANGUAGE_NAMES) as SupportedLanguage[]).map((lang) => (
              <TouchableOpacity
                key={`display-${lang}`}
                style={styles.dropdownItem}
                onPress={() => {
                  updateSetting('displayLanguage', lang);
                  setIsDisplayLangOpen(false);
                }}
              >
                <Ionicons 
                  name={settings.displayLanguage === lang ? "radio-button-on" : "radio-button-off"} 
                  size={22} 
                  color={settings.displayLanguage === lang ? '#E53935' : theme.textSecondary} 
                  style={{ marginRight: 10 }} 
                />
                <Text style={styles.dropdownItemText}>{LANGUAGE_NAMES[lang]}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.divider} />

        <View style={styles.languageSectionHeader}>
          <Text style={styles.label}>{t('settings.languages.speech')}</Text>
          <View style={styles.pillBadge}>
            <Text style={styles.pillBadgeText}>{t('settings.languages.speech_desc')}</Text>
          </View>
        </View>
        <TouchableOpacity 
          style={styles.selectInput} 
          activeOpacity={0.7}
          onPress={() => setIsSpeechLangOpen(!isSpeechLangOpen)}
        >
          <Text style={styles.selectText}>{LANGUAGE_NAMES[settings.speechLanguage]}</Text>
          <Ionicons name={isSpeechLangOpen ? "chevron-up" : "chevron-down"} size={20} color={theme.textSecondary} />
        </TouchableOpacity>
        {isSpeechLangOpen && (
          <View style={styles.dropdownContainer}>
            {(Object.keys(LANGUAGE_NAMES) as SupportedLanguage[]).map((lang) => (
              <TouchableOpacity
                key={`speech-${lang}`}
                style={styles.dropdownItem}
                onPress={() => {
                  updateSetting('speechLanguage', lang);
                  setIsSpeechLangOpen(false);
                }}
              >
                <Ionicons 
                  name={settings.speechLanguage === lang ? "radio-button-on" : "radio-button-off"} 
                  size={22} 
                  color={settings.speechLanguage === lang ? '#E53935' : theme.textSecondary} 
                  style={{ marginRight: 10 }} 
                />
                <Text style={styles.dropdownItemText}>{LANGUAGE_NAMES[lang]}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Voice Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('settings.voice.title')}</Text>
        
        <Text style={styles.label}>{t('settings.voice.engine')}</Text>
        <TouchableOpacity 
          style={styles.selectInput} 
          activeOpacity={0.7}
          onPress={() => setIsEngineDropdownOpen(!isEngineDropdownOpen)}
        >
          <Text style={styles.selectText}>
            {settings.activeEngine === 'system' ? 'System TTS' : settings.activeEngine === 'cloud' ? 'Cloud TTS' : 'Kokoro TTS'}
          </Text>
          <Ionicons name={isEngineDropdownOpen ? "chevron-up" : "chevron-down"} size={20} color={theme.textSecondary} />
        </TouchableOpacity>

        {isEngineDropdownOpen && (
          <View style={{ marginTop: 12, marginBottom: 16, backgroundColor: theme.background, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: theme.border }}>
            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}
              onPress={() => updateSetting('activeEngine', 'system')}
            >
              <Ionicons name={settings.activeEngine === 'system' ? "radio-button-on" : "radio-button-off"} size={22} color={settings.activeEngine === 'system' ? '#E53935' : theme.textSecondary} style={{ marginRight: 10 }} />
              <Ionicons name="phone-portrait-outline" size={18} color={theme.textSecondary} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 16, color: theme.text, fontFamily: 'Outfit-Medium' }}>System TTS</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}
              onPress={() => updateSetting('activeEngine', 'cloud')}
            >
              <Ionicons name={settings.activeEngine === 'cloud' ? "radio-button-on" : "radio-button-off"} size={22} color={settings.activeEngine === 'cloud' ? '#E53935' : theme.textSecondary} style={{ marginRight: 10 }} />
              <Ionicons name="cloud-outline" size={18} color={theme.textSecondary} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 16, color: theme.text, fontFamily: 'Outfit-Medium' }}>Cloud TTS (High Quality)</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}
              onPress={() => {
                if (kokoroState === 'installed') {
                  updateSetting('activeEngine', 'kokoro');
                } else {
                  Alert.alert('Kokoro TTS', 'Please download the Kokoro TTS models first.');
                }
              }}
            >
              <Ionicons name={settings.activeEngine === 'kokoro' ? "radio-button-on" : "radio-button-off"} size={22} color={settings.activeEngine === 'kokoro' ? '#E53935' : theme.textSecondary} style={{ marginRight: 10 }} />
              <Ionicons name="cloud-offline-outline" size={18} color={theme.textSecondary} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 16, color: theme.text, fontFamily: 'Outfit-Medium' }}>Kokoro TTS</Text>
            </TouchableOpacity>

            <View style={{ marginLeft: 32 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={[styles.switchSubtitle, { color: kokoroState === 'installed' ? '#4CAF50' : theme.textSecondary }]}>
                  {kokoroState === 'installed' ? 'Models Installed' : kokoroState === 'downloading' ? `Downloading... ${Math.round(kokoroProgress * 100)}%` : 'Models Not Installed (~100MB)'}
                </Text>
              </View>
              
              {kokoroState === 'downloading' && (
                <View style={{ height: 6, backgroundColor: theme.border, borderRadius: 3, marginBottom: 12 }}>
                  <View style={{ height: '100%', width: `${kokoroProgress * 100}%`, backgroundColor: '#E53935', borderRadius: 3 }} />
                </View>
              )}


            </View>
          </View>
        )}

        <Text style={styles.label}>{t('settings.voice.gender')}</Text>
        <View style={styles.genderContainer}>
          <TouchableOpacity
            style={[styles.genderOption, settings.voiceGender === 'female' && styles.genderOptionSelected]}
            onPress={() => updateSetting('voiceGender', 'female')}
          >
            <Ionicons name="woman" size={18} color={settings.voiceGender === 'female' ? '#FFF' : theme.textSecondary} style={{ marginRight: 6 }} />
            <Text style={[styles.genderOptionText, settings.voiceGender === 'female' && styles.genderOptionTextSelected]}>{t('settings.voice.female')}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.genderOption, settings.voiceGender === 'male' && styles.genderOptionSelected]}
            onPress={() => updateSetting('voiceGender', 'male')}
          >
            <Ionicons name="man" size={18} color={settings.voiceGender === 'male' ? '#FFF' : theme.textSecondary} style={{ marginRight: 6 }} />
            <Text style={[styles.genderOptionText, settings.voiceGender === 'male' && styles.genderOptionTextSelected]}>{t('settings.voice.male')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sliderContainer}>
          <View style={styles.sliderHeader}>
            <Text style={styles.label}>{t('settings.voice.speed')}</Text>
            <View style={styles.valueBadge}>
              <Text style={styles.sliderValue}>{settings.speed.toFixed(1)}x</Text>
            </View>
          </View>
          <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={0.5}
            maximumValue={2.0}
            step={0.1}
            value={settings.speed}
            onValueChange={(val) => updateSetting('speed', val)}
            minimumTrackTintColor="#E53935"
            maximumTrackTintColor="#E8E4D9"
            thumbTintColor="#E53935"
          />
        </View>

        <View style={styles.sliderContainer}>
          <View style={styles.sliderHeader}>
            <Text style={styles.label}>{t('settings.voice.pitch')}</Text>
            <View style={styles.valueBadge}>
              <Text style={styles.sliderValue}>{settings.pitch.toFixed(1)}x</Text>
            </View>
          </View>
          <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={0.5}
            maximumValue={2.0}
            step={0.1}
            value={settings.pitch}
            onValueChange={(val) => updateSetting('pitch', val)}
            minimumTrackTintColor="#E53935"
            maximumTrackTintColor="#E8E4D9"
            thumbTintColor="#E53935"
          />
        </View>

        <TouchableOpacity style={styles.testBtn} onPress={handleTestVoice}>
          <Ionicons name="volume-high" size={18} color="#FFF" style={{marginRight: 8}} />
          <Text style={styles.testBtnText}>{t('settings.voice.test')}</Text>
        </TouchableOpacity>

      </View>

      {/* Accessibility Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('settings.accessibility.title')}</Text>

        <View style={styles.switchRow}>
          <View style={styles.switchTextContainer}>
            <Text style={styles.switchTitle}>{t('settings.accessibility.high_contrast')}</Text>
            <Text style={styles.switchSubtitle}>{t('settings.accessibility.high_contrast_desc')}</Text>
          </View>
          <Switch
            value={settings.highContrast}
            onValueChange={(val) => updateSetting('highContrast', val)}
            trackColor={{ false: '#D9D9D9', true: '#E53935' }}
            thumbColor={'#FFF'}
          />
        </View>

        <View style={[styles.switchRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
          <View style={styles.switchTextContainer}>
            <Text style={styles.switchTitle}>{t('settings.accessibility.vibration')}</Text>
            <Text style={styles.switchSubtitle}>{t('settings.accessibility.vibration_desc')}</Text>
          </View>
          <Switch
            value={settings.vibration}
            onValueChange={(val) => updateSetting('vibration', val)}
            trackColor={{ false: '#D9D9D9', true: '#E53935' }}
            thumbColor={'#FFF'}
          />
        </View>
      </View>

      {/* About Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('settings.about.title')}</Text>
        <Text style={styles.aboutText}>
          {t('settings.about.desc')}
        </Text>
      </View>

    </ScrollView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#81C784',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.text,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textSecondary,
    letterSpacing: 1,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: theme.border,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.navy, // Deep navy matching screenshot
    marginBottom: 20,
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.text,
    marginBottom: 4,
  },
  profileGender: {
    fontSize: 14,
    color: theme.textSecondary,
    textTransform: 'capitalize',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface === '#FFFFFF' ? '#FFF0F0' : '#331515',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.surface === '#FFFFFF' ? '#FFCDD2' : '#E53935',
  },
  resetBtnText: {
    color: '#E53935',
    fontWeight: '600',
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.navy,
    marginBottom: 12,
  },
  selectInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 24,
  },
  selectText: {
    fontSize: 16,
    color: theme.text,
  },
  languageSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pillBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
  },
  pillBadgeText: {
    fontSize: 12,
    color: theme.textSecondary,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: theme.border,
    marginVertical: 16,
  },
  dropdownContainer: {
    marginTop: -16,
    marginBottom: 24,
    backgroundColor: theme.background,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  dropdownItemText: {
    fontSize: 16,
    color: theme.text,
    fontFamily: 'Outfit-Medium',
  },
  genderContainer: {
    flexDirection: 'row',
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    borderRadius: 20,
    padding: 4,
    marginBottom: 24,
  },
  genderOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
  },
  genderOptionSelected: {
    backgroundColor: '#E53935',
  },
  genderOptionText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: theme.textSecondary,
  },
  genderOptionTextSelected: {
    color: '#FFF',
  },
  sliderContainer: {
    marginBottom: 24,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4, // Adjusted for slider component
  },
  valueBadge: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#EAE1D1' : '#333333',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sliderValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.navy,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E53935',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 24,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  testBtnText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  switchTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  switchTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.navy,
    marginBottom: 4,
  },
  switchSubtitle: {
    fontSize: 14,
    color: theme.textSecondary,
    lineHeight: 20,
  },
  aboutText: {
    fontSize: 16,
    color: theme.textSecondary,
    lineHeight: 24,
  },
});
