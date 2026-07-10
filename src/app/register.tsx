import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Alert, NativeModules } from 'react-native';
import { z } from 'zod';
import { darkTheme, lightTheme } from '../constants/colors';
import { useSettings } from '../context/SettingsContext';
import { useUser } from '../context/UserContext';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInAnonymously, signInWithPopup } from 'firebase/auth';
import { auth, GoogleAuthProvider, signInWithCredential } from '../services/firebase';
import { useEffect } from 'react';

const hasNativeGoogleSignin = Platform.OS === 'web' || !!NativeModules.RNGoogleSignin;

let GoogleSignin: any = null;
if (hasNativeGoogleSignin && Platform.OS !== 'web') {
  try {
    GoogleSignin = require('@react-native-google-signin/google-signin').GoogleSignin;
  } catch (e) {
    console.warn("Failed to load GoogleSignin module:", e);
  }
}

const authSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

const profileSchema = z.object({
  username: z.string().min(1, { message: 'Name is required' }).max(50),
  gender: z.string().min(1, { message: 'Please select an option' }),
  age: z.string().min(1, { message: 'Age is required' }).refine(val => !isNaN(Number(val)) && Number(val) > 0, {
    message: 'Age must be a valid positive number',
  }),
});

type AuthFormData = z.infer<typeof authSchema>;
type ProfileFormData = z.infer<typeof profileSchema>;

const GENDER_OPTIONS = [
  { id: 'female', label: 'Female', emoji: '👩' },
  { id: 'male', label: 'Male', emoji: '👨' },
];

export default function RegisterScreen() {
  const router = useRouter();
  const { firebaseUser, saveUser, logout } = useUser();
  const { settings, updateSetting } = useSettings();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const theme = settings.highContrast ? darkTheme : lightTheme;
  const styles = getStyles(theme);

  useEffect(() => {
    if (GoogleSignin) {
      try {
        GoogleSignin.configure({
          webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '157055549346-mjq136a836h4b1f5k5h2r4l7g4115vhl.apps.googleusercontent.com',
        });
      } catch (e) {
        console.warn("Failed to configure GoogleSignin:", e);
      }
    }
  }, []);

  useEffect(() => {
    setIsSubmitting(false);
  }, [firebaseUser]);

  // Form for Auth (Login / Signup)
  const {
    control: authControl,
    handleSubmit: handleAuthSubmit,
    formState: { errors: authErrors },
  } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // Form for Profile Onboarding
  const {
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    setValue: setProfileValue,
    watch: watchProfile,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: '',
      gender: '',
      age: '',
    },
  });

  const selectedGender = watchProfile('gender');

  const onAuthSubmit = async (data: AuthFormData) => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      if (isRegisterMode) {
        await createUserWithEmailAndPassword(auth, data.email, data.password);
      } else {
        await signInWithEmailAndPassword(auth, data.email, data.password);
      }
    } catch (error: any) {
      console.error(error);
      let friendlyMessage = 'Authentication failed. Please check your credentials.';
      if (error.code === 'auth/email-already-in-use') {
        friendlyMessage = 'This email is already registered. Try logging in.';
      } else if (error.code === 'auth/invalid-credential') {
        friendlyMessage = 'Incorrect email or password.';
      } else if (error.code === 'auth/weak-password') {
        friendlyMessage = 'Password should be at least 6 characters.';
      }
      setAuthError(friendlyMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onGuestLogin = async () => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      await signInAnonymously(auth);
    } catch (error: any) {
      console.error(error);
      setAuthError('Failed to start guest session.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onGoogleSignIn = async () => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      if (Platform.OS === 'web') {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } else {
        if (!GoogleSignin) {
          Alert.alert(
            'Development Build Required',
            'Google Sign-In is not supported in Expo Go. Please run a custom development build to test native Google Sign-in, or use Email/Password/Guest login.'
          );
          return;
        }
        await GoogleSignin.hasPlayServices();
        const userInfo = await GoogleSignin.signIn();
        const idToken = (userInfo as any)?.data?.idToken || (userInfo as any)?.idToken;
        if (!idToken) {
          throw new Error('Google Sign-In returned no ID Token.');
        }
        const credential = GoogleAuthProvider.credential(idToken);
        await signInWithCredential(auth, credential);
      }
    } catch (error: any) {
      console.error(error);
      if (error.code !== 'SIGN_IN_CANCELLED') {
        setAuthError(error.message || 'Google Sign-In failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const onProfileSubmit = async (data: ProfileFormData) => {
    setIsSubmitting(true);
    try {
      await saveUser({
        username: data.username,
        gender: data.gender,
        age: parseInt(data.age, 10),
        hasCompletedOnboarding: true,
      });
      // Set the voice gender preference based on the user's selected gender
      if (data.gender === 'male' || data.gender === 'female') {
        await updateSetting('voiceGender', data.gender);
      }
      router.replace('/(tabs)/home');
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Ionicons name="chatbubble-ellipses" size={24} color="#FFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {!firebaseUser ? (isRegisterMode ? 'Create Account' : 'Welcome Back') : 'Set Up Profile'}
              </Text>
              <Text style={styles.subtitle}>
                {!firebaseUser 
                  ? 'Your identity is secure. Your speech data stays local.' 
                  : 'Let\'s set up your local profile info.'}
              </Text>
            </View>
          </View>

          {authError && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={20} color={theme.error} />
              <Text style={styles.errorBannerText}>{authError}</Text>
            </View>
          )}

          {!firebaseUser ? (
            // STEP 1: Authentication Form
            <View>
              <View style={styles.inputSection}>
                <Text style={styles.label}>Email Address</Text>
                <Controller
                  control={authControl}
                  name="email"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, authErrors.email && styles.inputError]}
                      placeholder="email@example.com"
                      placeholderTextColor={theme.textSecondary}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {authErrors.email && <Text style={styles.errorText}>{authErrors.email.message}</Text>}
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.label}>Password</Text>
                <Controller
                  control={authControl}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, authErrors.password && styles.inputError]}
                      placeholder="••••••••"
                      placeholderTextColor={theme.textSecondary}
                      secureTextEntry
                      autoCapitalize="none"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {authErrors.password && <Text style={styles.errorText}>{authErrors.password.message}</Text>}
              </View>

              <TouchableOpacity
                style={[styles.button, isSubmitting && styles.buttonDisabled]}
                onPress={handleAuthSubmit(onAuthSubmit)}
                disabled={isSubmitting}
              >
                <Text style={styles.buttonText}>
                  {isSubmitting 
                    ? (isRegisterMode ? 'Creating Account...' : 'Logging In...') 
                    : (isRegisterMode ? 'Sign Up' : 'Log In')}
                </Text>
                {!isSubmitting && <Ionicons name="arrow-forward" size={20} color="#FFF" style={{ marginLeft: 8 }} />}
              </TouchableOpacity>

              <View style={styles.dividerContainer}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={[styles.googleButton, isSubmitting && styles.buttonDisabled]}
                onPress={onGoogleSignIn}
                disabled={isSubmitting}
              >
                <Ionicons name="logo-google" size={20} color="#EA4335" style={{ marginRight: 8 }} />
                <Text style={styles.googleButtonText}>Sign in with Google</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryButton, isSubmitting && styles.buttonDisabled]}
                onPress={onGuestLogin}
                disabled={isSubmitting}
              >
                <Ionicons name="person-outline" size={20} color={theme.primary} style={{ marginRight: 8 }} />
                <Text style={styles.secondaryButtonText}>Continue as Guest</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.toggleModeBtn} 
                onPress={() => {
                  setIsRegisterMode(!isRegisterMode);
                  setAuthError(null);
                }}
              >
                <Text style={styles.toggleModeText}>
                  {isRegisterMode ? 'Already have an account? Log In' : 'New to Speakeasy? Sign Up'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            // STEP 2: Local Onboarding Details Form
            <View>
              <View style={styles.inputSection}>
                <Text style={styles.label}>Name</Text>
                <Controller
                  control={profileControl}
                  name="username"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, profileErrors.username && styles.inputError]}
                      placeholder="e.g. Reagan"
                      placeholderTextColor={theme.textSecondary}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {profileErrors.username && <Text style={styles.errorText}>{profileErrors.username.message}</Text>}
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.label}>Age</Text>
                <Controller
                  control={profileControl}
                  name="age"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, profileErrors.age && styles.inputError]}
                      placeholder="e.g. 25"
                      placeholderTextColor={theme.textSecondary}
                      keyboardType="numeric"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {profileErrors.age && <Text style={styles.errorText}>{profileErrors.age.message}</Text>}
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.label}>Select Gender</Text>
                <View style={styles.genderGrid}>
                  {GENDER_OPTIONS.map((option) => {
                    const isSelected = selectedGender === option.id;
                    return (
                      <TouchableOpacity
                        key={option.id}
                        style={[styles.genderBtn, isSelected && styles.genderBtnSelected]}
                        onPress={() => setProfileValue('gender', option.id, { shouldValidate: true })}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.genderEmoji}>{option.emoji}</Text>
                        <Text style={[styles.genderLabel, isSelected && styles.genderLabelSelected]}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {profileErrors.gender && <Text style={styles.errorText}>{profileErrors.gender.message}</Text>}
              </View>

              <TouchableOpacity
                style={[styles.button, isSubmitting && styles.buttonDisabled]}
                onPress={handleProfileSubmit(onProfileSubmit)}
                disabled={isSubmitting}
              >
                <Text style={styles.buttonText}>
                  {isSubmitting ? 'Saving Profile...' : 'Start communicating'}
                </Text>
                {!isSubmitting && <Ionicons name="checkmark-circle" size={20} color="#FFF" style={{ marginLeft: 8 }} />}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.backToLoginBtn}
                onPress={async () => {
                  setIsSubmitting(true);
                  try {
                    await logout();
                  } catch (e) {
                    console.error("Logout failed:", e);
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                disabled={isSubmitting}
              >
                <Text style={styles.backToLoginText}>Back to Log In</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={styles.footerText}>
            No tracking of spoken words. Saved securely on this device only.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: 32,
    padding: 24,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: theme.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E53935',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: theme.textSecondary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface === '#FFFFFF' ? '#FEEBEE' : '#2D1F21',
    borderRadius: 16,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.error,
  },
  errorBannerText: {
    flex: 1,
    color: theme.text,
    fontSize: 13,
    marginLeft: 8,
  },
  inputSection: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: theme.text,
  },
  inputError: {
    borderColor: theme.error,
  },
  errorText: {
    color: theme.error,
    fontSize: 12,
    marginTop: 4,
  },
  genderGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  genderBtn: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderWidth: 2,
    borderColor: theme.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  genderBtnSelected: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#FFF0F0' : '#331515',
    borderColor: '#E53935',
  },
  genderEmoji: {
    fontSize: 24,
    marginRight: 12,
  },
  genderLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.textSecondary,
  },
  genderLabelSelected: {
    color: '#E53935',
  },
  button: {
    backgroundColor: '#E53935',
    borderRadius: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  secondaryButton: {
    borderWidth: 2,
    borderColor: theme.primary,
    borderRadius: 24,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  secondaryButtonText: {
    color: theme.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  googleButton: {
    borderWidth: 2,
    borderColor: '#EA4335',
    borderRadius: 24,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  googleButtonText: {
    color: '#EA4335',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.border,
  },
  dividerText: {
    marginHorizontal: 12,
    color: theme.textSecondary,
    fontSize: 14,
  },
  toggleModeBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  toggleModeText: {
    color: theme.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  backToLoginBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  backToLoginText: {
    color: theme.primary,
    fontWeight: '600',
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
    color: theme.textSecondary,
    marginTop: 16,
  },
});
