import { Injectable, NgZone } from '@angular/core';
import { Subject } from 'rxjs';

export interface VoiceParsedExpense {
  title: string;
  amount: number;
  category: string;
  categoryId?: string;
  date: Date;
  dateString: string;
  confidence: number;
  rawText: string;
}

@Injectable({
  providedIn: 'root'
})
export class VoiceAIService {
  private recognition: any;
  private isListening = false;
  private commandSubject = new Subject<VoiceParsedExpense>();
  private errorSubject = new Subject<string>();
  private listeningSubject = new Subject<boolean>();

  // Category keywords for AI detection
  private categoryKeywords: { [key: string]: string[] } = {
    'Food': ['lunch', 'dinner', 'breakfast', 'food', 'restaurant', 'cafe', 'coffee', 'pizza', 'burger', 'meal', 'snacks', 'groceries', 'milk', 'bread', 'rice', 'vegetables', 'fruits', 'tea', 'chai', 'biryani', 'paneer', 'samosa', 'chapati', 'curry'],
    'Entertainment': ['movie', 'netflix', 'spotify', 'amazon prime', 'game', 'concert', 'show', 'ticket', 'cinema', 'theatre', 'party', 'music', 'film', 'entertainment'],
    'Shopping': ['shirt', 'pants', 'dress', 'clothes', 'shoes', 'bag', 'accessories', 'amazon', 'flipkart', 'online', 'shopping', 'mall', 'jeans', 't-shirt', 'mobile', 'phone', 'watch'],
    'Travel': ['taxi', 'uber', 'ola', 'bus', 'train', 'flight', 'petrol', 'diesel', 'fuel', 'parking', 'toll', 'metro', 'cab', 'auto', 'travel', 'journey', 'trip'],
    'Bills': ['electricity', 'water', 'gas', 'bill', 'internet', 'wifi', 'phone', 'mobile', 'recharge', 'maintenance', 'emi', 'bills', 'electric', 'current'],
    'Healthcare': ['doctor', 'medicine', 'hospital', 'clinic', 'medical', 'health', 'gym', 'fitness', 'pharmacy', 'checkup', 'healthcare', 'tablet', 'capsule', 'vitamin'],
    'Education': ['book', 'course', 'class', 'training', 'workshop', 'seminar', 'college', 'school', 'tuition', 'fees', 'education', 'study', 'library', 'exam'],
    'Rent': ['rent', 'lease', 'deposit', 'maintenance', 'house', 'flat', 'room'],
    'Transportation': ['fuel', 'petrol', 'diesel', 'uber', 'ola', 'taxi', 'bus', 'train', 'metro', 'auto', 'transport'],
    'Personal Care': ['salon', 'haircut', 'spa', 'massage', 'beauty', 'grooming', 'parlour', 'saloon', 'facial'],
    'Miscellaneous': ['other', 'misc', 'random', 'general', 'miscellaneous']
  };

  // Month mapping (January = 1)
  private monthMap: { [key: string]: number } = {
    'january': 1, 'february': 2, 'march': 3, 'april': 4,
    'may': 5, 'june': 6, 'july': 7, 'august': 8,
    'september': 9, 'october': 10, 'november': 11, 'december': 12,
    'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4,
    'jun': 6, 'jul': 7, 'aug': 8, 'sep': 9,
    'oct': 10, 'nov': 11, 'dec': 12
  };

  constructor(private ngZone: NgZone) {
    this.initVoiceRecognition();
  }

  private initVoiceRecognition() {
    if (typeof window === 'undefined') {
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || 
                              (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      this.errorSubject.next('Voice recognition not supported. Please use Chrome, Edge, or Safari.');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = 'en-US';
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => {
      this.ngZone.run(() => {
        this.isListening = true;
        this.listeningSubject.next(true);
        console.log('🎤 Voice recognition started');
      });
    };

    this.recognition.onresult = (event: any) => {
      const command = event.results[0][0].transcript;
      const confidence = event.results[0][0].confidence;
      
      console.log(`🎤 Voice recognized: "${command}" (confidence: ${confidence})`);
      
      this.ngZone.run(() => {
        const parsedExpense = this.parseExpense(command, confidence);
        this.commandSubject.next(parsedExpense);
      });
    };

    this.recognition.onerror = (event: any) => {
      this.ngZone.run(() => {
        let errorMessage = '';
        switch(event.error) {
          case 'no-speech':
            errorMessage = 'No speech detected. Please try again.';
            break;
          case 'audio-capture':
            errorMessage = 'Microphone not found. Please check your microphone.';
            break;
          case 'not-allowed':
            errorMessage = 'Microphone access denied. Please allow microphone access.';
            break;
          default:
            errorMessage = `Error: ${event.error}`;
        }
        this.errorSubject.next(errorMessage);
      });
      this.isListening = false;
      this.listeningSubject.next(false);
    };

    this.recognition.onend = () => {
      this.ngZone.run(() => {
        this.isListening = false;
        this.listeningSubject.next(false);
        console.log('🎤 Voice recognition ended');
      });
    };
  }

  // MAIN PARSING FUNCTION - AI Brain
  private parseExpense(text: string, confidence: number): VoiceParsedExpense {
    const lowerText = text.toLowerCase();
    
    // Initialize result
    const result: VoiceParsedExpense = {
      title: '',
      amount: 0,
      category: 'Miscellaneous',
      date: new Date(),
      dateString: '',
      confidence: confidence * 100,
      rawText: text
    };

    // 1. Extract AMOUNT - Find all numbers
    const amountMatches = text.match(/\d+(?:\.\d+)?/g);
    if (amountMatches) {
      // Take the largest number as amount
      result.amount = Math.max(...amountMatches.map(Number));
    }

    // 2. Extract DATE
    result.date = this.extractDate(lowerText);
    
    // Format date for input field (YYYY-MM-DD)
    const year = result.date.getFullYear();
    const month = String(result.date.getMonth() + 1).padStart(2, '0');
    const day = String(result.date.getDate()).padStart(2, '0');
    result.dateString = `${year}-${month}-${day}`;

    // 3. Extract CATEGORY using keyword matching
    result.category = this.extractCategory(lowerText);

    // 4. Extract TITLE - FIXED: Clean title without amount and common words
    result.title = this.extractTitle(text, result.amount);

    return result;
  }

  // 📅 Date Extraction - Handles past dates correctly
  private extractDate(text: string): Date {
    const today = new Date();
    
    // Check for relative dates
    if (text.includes('yesterday')) {
      const date = new Date();
      date.setDate(today.getDate() - 1);
      return date;
    }
    
    if (text.includes('today')) {
      return today;
    }
    
    if (text.includes('tomorrow')) {
      const date = new Date();
      date.setDate(today.getDate() + 1);
      return date;
    }

    if (text.includes('last week')) {
      const date = new Date();
      date.setDate(today.getDate() - 7);
      return date;
    }

    if (text.includes('last month')) {
      const date = new Date();
      date.setMonth(today.getMonth() - 1);
      return date;
    }

    // Check for specific dates: "15th march", "march 15", "15/03"
    
    // Pattern 1: 15th march, 15th march 2026
    const pattern1 = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)(?:\s+(\d{4}))?/i);
    if (pattern1) {
      const day = parseInt(pattern1[1]);
      const monthStr = pattern1[2].toLowerCase().substring(0, 3);
      const year = pattern1[3] ? parseInt(pattern1[3]) : today.getFullYear();
      
      for (let [name, num] of Object.entries(this.monthMap)) {
        if (name.startsWith(monthStr)) {
          return new Date(year, num - 1, day);
        }
      }
    }

    // Pattern 2: march 15, march 15 2026
    const pattern2 = text.match(/([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?/i);
    if (pattern2) {
      const monthStr = pattern2[1].toLowerCase().substring(0, 3);
      const day = parseInt(pattern2[2]);
      const year = pattern2[3] ? parseInt(pattern2[3]) : today.getFullYear();
      
      for (let [name, num] of Object.entries(this.monthMap)) {
        if (name.startsWith(monthStr)) {
          return new Date(year, num - 1, day);
        }
      }
    }

    // Pattern 3: 15/03/2026, 15-03-2026
    const pattern3 = text.match(/(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{4}))?/);
    if (pattern3) {
      const day = parseInt(pattern3[1]);
      const month = parseInt(pattern3[2]);
      const year = pattern3[3] ? parseInt(pattern3[3]) : today.getFullYear();
      return new Date(year, month - 1, day);
    }

    return today;
  }

  // 🏷️ Category Extraction
  private extractCategory(text: string): string {
    let bestCategory = 'Miscellaneous';
    let maxMatches = 0;

    for (let [category, keywords] of Object.entries(this.categoryKeywords)) {
      let matches = 0;
      for (let keyword of keywords) {
        if (text.includes(keyword)) {
          matches++;
          // Bonus for exact word match
          const regex = new RegExp(`\\b${keyword}\\b`, 'i');
          if (regex.test(text)) {
            matches += 2;
          }
        }
      }
      
      if (matches > maxMatches) {
        maxMatches = matches;
        bestCategory = category;
      }
    }

    return bestCategory;
  }

  // 🏷️ FIXED: Extract clean title (only "Lunch", not "lunch 500 rupees")
  private extractTitle(text: string, amount: number): string {
    // Remove the amount from the text
    let cleanText = text.replace(new RegExp(amount.toString(), 'g'), '');
    
    // Remove common words
    const removeWords = ['rupees', 'rupee', 'rs', 'inr', 'for', 'on', 'at', 'the', 'a', 'an', 'and', 'with', 'paid', 'spent', 'bought', 'purchased', 'yesterday', 'today', 'tomorrow', 'last', 'this', 'month', 'week', 'year', 'rupe', 'rupay', 'only'];
    
    removeWords.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      cleanText = cleanText.replace(regex, '');
    });

    // Split into words and filter empty strings
    const words = cleanText.split(' ').filter(w => w.trim().length > 0);
    
    // Take first 2 words max for title
    const titleWords = words.slice(0, 2);
    
    if (titleWords.length === 0) {
      return 'Expense';
    }
    
    // Capitalize first letter of each word
    return titleWords
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ')
      .trim();
  }

  // Match category with user's categories from DB
  matchCategoryWithUserCategories(aiCategory: string, userCategories: any[]): string {
    const matched = userCategories.find(c => 
      c.name.toLowerCase() === aiCategory.toLowerCase() ||
      c.name.toLowerCase().includes(aiCategory.toLowerCase()) ||
      aiCategory.toLowerCase().includes(c.name.toLowerCase())
    );
    return matched ? matched._id : '';
  }

  // Public methods
  startListening(): void {
    if (this.recognition && !this.isListening) {
      try {
        this.recognition.start();
      } catch (err) {
        console.error('Error starting voice recognition:', err);
        this.errorSubject.next('Failed to start voice recognition');
      }
    }
  }

  stopListening(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }

  // Observables
  onCommand() {
    return this.commandSubject.asObservable();
  }

  onError() {
    return this.errorSubject.asObservable();
  }

  onListeningState() {
    return this.listeningSubject.asObservable();
  }
}