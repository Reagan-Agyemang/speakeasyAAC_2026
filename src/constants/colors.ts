export const lightTheme = {
  primary: '#E53935',
  background: '#F7F3EB',
  surface: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#666666',
  border: '#E8E4D9',
  error: '#B00020',
  navy: '#002B49',
};

export const darkTheme = {
  primary: '#EF5350', // Slightly lighter red for dark mode contrast
  background: '#121212',
  surface: '#1E1E1E',
  text: '#FFFFFF',
  textSecondary: '#B3B3B3',
  border: '#333333',
  error: '#CF6679',
  navy: '#90CAF9', // Lighter blue for dark mode
};

// Kept for backwards compatibility if needed, but components should use lightTheme/darkTheme
export const Colors = lightTheme;

export const CategoryColors = {
  greetings: '#FFE082', // Yellow
  needs: '#81C784',     // Green
  feelings: '#64B5F6',  // Blue
  food: '#FFB74D',      // Orange
  activities: '#BA68C8', // Purple
  people: '#F06292',    // Pink
  medical: '#E57373',   // Red
  emergency: '#D32F2F', // Dark Red
  family: '#FFD54F',    // Deep Yellow
  school: '#4FC3F7',    // Light Blue
};
