import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChatHistory } from '../../context/ChatHistoryContext';
import { useSettings } from '../../context/SettingsContext';
import { lightTheme, darkTheme } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { SpeechService } from '../../services/speech.service';
import { Message } from '../../types/history';
import { GestureHandlerRootView, GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import { useTranslation } from 'react-i18next';

// Helper to format dates
const formatDateHeader = (timestamp: number, t: any) => {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return t('history.today', { defaultValue: 'Today' });
  } else if (date.toDateString() === yesterday.toDateString()) {
    return t('history.yesterday', { defaultValue: 'Yesterday' });
  } else {
    return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  }
};

const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Group messages by date
const groupMessages = (messages: Message[], t: any) => {
  const groups: { title: string; data: Message[] }[] = [];
  
  messages.forEach((msg) => {
    const dateTitle = formatDateHeader(msg.timestamp, t);
    const lastGroup = groups[groups.length - 1];
    
    if (lastGroup && lastGroup.title === dateTitle) {
      lastGroup.data.push(msg);
    } else {
      groups.push({ title: dateTitle, data: [msg] });
    }
  });
  
  return groups;
};

const MessageBubble = React.memo(({ item, translateX, onLongPress, styles }: any) => {
  const isUser = item.sender === 'user';
  
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowListener]}>
      <Animated.View style={[styles.bubbleContainer, animatedStyle]}>
        <TouchableOpacity 
          onLongPress={() => onLongPress(item)}
          activeOpacity={0.8}
          style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleListener]}
        >
          {item.emoji && <Text style={styles.messageEmoji}>{item.emoji}</Text>}
          <Text style={[styles.messageText, isUser ? styles.messageTextUser : styles.messageTextListener]}>
            {item.text}
          </Text>
        </TouchableOpacity>
      </Animated.View>
      
      <Animated.View style={[styles.timestampContainer, animatedStyle]}>
        <Text style={styles.timestampText}>{formatTime(item.timestamp)}</Text>
      </Animated.View>
    </View>
  );
});

export default function HistoryTabScreen() {
  const { messages, clearHistory, deleteMessage } = useChatHistory();
  const { settings } = useSettings();
  const theme = settings.highContrast ? darkTheme : lightTheme;
  const styles = getStyles(theme);
  const { t } = useTranslation();

  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

  // Swipe gesture for timestamps using Reanimated v4 / Gesture Handler v2 API
  const translateX = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .onChange((event) => {
      // Allow swiping left up to -80px
      if (event.translationX < -80) {
        translateX.value = -80;
      } else if (event.translationX > 0) {
        translateX.value = 0;
      } else {
        translateX.value = event.translationX;
      }
    })
    .onFinalize(() => {
      // Snap back to 0 on release
      translateX.value = withSpring(0);
    });

  const handleClearAll = () => {
    Alert.alert(
      t('history.clear_confirm_title', { defaultValue: 'Clear Conversation?' }),
      t('history.clear_confirm_desc', { defaultValue: 'Are you sure you want to delete this conversation? This action cannot be undone.' }),
      [
        { text: t('history.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        { text: t('history.clear_btn', { defaultValue: 'Clear' }), style: 'destructive', onPress: () => clearHistory() },
      ]
    );
  };

  const handleLongPress = (msg: Message) => {
    setSelectedMessage(msg);
  };

  const handleSpeakAgain = () => {
    if (selectedMessage) {
      SpeechService.speak(selectedMessage.text);
      setSelectedMessage(null);
    }
  };

  const handleCopy = async () => {
    if (selectedMessage) {
      await Clipboard.setStringAsync(selectedMessage.text);
      Alert.alert(t('history.copied_title', { defaultValue: 'Copied' }), t('history.copied_desc', { defaultValue: 'Message copied to clipboard.' }));
      setSelectedMessage(null);
    }
  };

  const handleDelete = () => {
    if (selectedMessage) {
      Alert.alert(
        t('history.delete_confirm_title', { defaultValue: 'Delete Message' }),
        t('history.delete_confirm_desc', { defaultValue: 'Are you sure you want to delete this message?' }),
        [
          { text: t('history.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
          { 
            text: t('history.delete', { defaultValue: 'Delete' }), 
            style: 'destructive', 
            onPress: () => {
              deleteMessage(selectedMessage.id);
              setSelectedMessage(null);
            } 
          },
        ]
      );
    }
  };

  // Prepare flattened data for FlatList to support sticky headers if needed, 
  // but using a SectionList-like approach with FlatList inverted requires some array manipulation.
  // We want the most recent at the bottom. The context already stores them chronologically.
  const groups = groupMessages(messages, t);
  
  // Flattening for inverted flatlist (newest first)
  const flattenedData: any[] = [];
  // Reverse iterate through groups so newest group is first in the inverted list
  for (let i = groups.length - 1; i >= 0; i--) {
    const group = groups[i];
    // Add messages (reversed)
    for (let j = group.data.length - 1; j >= 0; j--) {
      flattenedData.push({ type: 'message', data: group.data[j] });
    }
    // Add header after the messages (so it appears above them in inverted list)
    flattenedData.push({ type: 'header', title: group.title, id: `header-${i}` });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('history.title')}</Text>
          {messages.length > 0 && (
            <TouchableOpacity onPress={handleClearAll} style={styles.clearBtn} hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
              <Ionicons name="trash-outline" size={24} color={theme.error || '#E53935'} />
            </TouchableOpacity>
          )}
        </View>

        {/* Chat Area */}
        <GestureDetector gesture={panGesture}>
          <Animated.View style={styles.chatContainer}>
            {messages.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="chatbubbles-outline" size={64} color={theme.textSecondary} style={{ opacity: 0.5, marginBottom: 16 }} />
                <Text style={styles.emptyStateText}>{t('history.no_history')}</Text>
                <Text style={styles.emptyStateSubtext}>{t('history.no_history_desc')}</Text>
              </View>
            ) : (
              <FlatList
                data={flattenedData}
                keyExtractor={(item, index) => item.type === 'message' ? item.data.id : item.id}
                inverted
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => {
                  if (item.type === 'header') {
                    return (
                      <View style={styles.dateHeaderContainer}>
                        <Text style={styles.dateHeaderText}>{item.title}</Text>
                      </View>
                    );
                  }
                  return <MessageBubble item={item.data} translateX={translateX} onLongPress={handleLongPress} styles={styles} />;
                }}
              />
            )}
          </Animated.View>
        </GestureDetector>
        
        {/* Context Menu Modal */}
        <Modal
          visible={!!selectedMessage}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedMessage(null)}
        >
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setSelectedMessage(null)}
          >
            <View style={styles.bottomSheet}>
              <View style={styles.bottomSheetHeader}>
                <Text style={styles.bottomSheetTitle}>{t('history.message_options', { defaultValue: 'Message Options' })}</Text>
              </View>
              
              <TouchableOpacity style={styles.actionBtn} onPress={handleSpeakAgain}>
                <Ionicons name="volume-high-outline" size={24} color={theme.text} />
                <Text style={styles.actionBtnText}>{t('history.speak_again', { defaultValue: 'Speak Again' })}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
                <Ionicons name="copy-outline" size={24} color={theme.text} />
                <Text style={styles.actionBtnText}>{t('history.copy', { defaultValue: 'Copy' })}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDestructive]} onPress={handleDelete}>
                <Ionicons name="trash-outline" size={24} color={theme.error || '#E53935'} />
                <Text style={[styles.actionBtnText, { color: theme.error || '#E53935' }]}>{t('history.delete', { defaultValue: 'Delete' })}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

      </View>
    </SafeAreaView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.background,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingHorizontal: 20,
    backgroundColor: theme.surface,
    zIndex: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.text,
  },
  clearBtn: {
    position: 'absolute',
    right: 20,
  },
  chatContainer: {
    flex: 1,
    backgroundColor: theme.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.textSecondary,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: theme.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  dateHeaderContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  dateHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.textSecondary,
    backgroundColor: theme.surface,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'center',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowListener: {
    justifyContent: 'flex-start',
  },
  bubbleContainer: {
    maxWidth: '75%',
    flexDirection: 'row',
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bubbleUser: {
    backgroundColor: theme.primary,
    borderBottomRightRadius: 4,
  },
  bubbleListener: {
    backgroundColor: theme.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: theme.border,
  },
  messageEmoji: {
    fontSize: 24,
    marginRight: 8,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  messageTextUser: {
    color: '#FFF',
  },
  messageTextListener: {
    color: theme.text,
  },
  timestampContainer: {
    position: 'absolute',
    right: -60, // Hidden off-screen relative to the bubble when not shifted
    width: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timestampText: {
    fontSize: 11,
    color: theme.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  bottomSheetHeader: {
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingBottom: 16,
  },
  bottomSheetTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.text,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  actionBtnDestructive: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    marginTop: 8,
    paddingTop: 16,
  },
  actionBtnText: {
    fontSize: 18,
    fontWeight: '500',
    color: theme.text,
    marginLeft: 16,
  },
});
