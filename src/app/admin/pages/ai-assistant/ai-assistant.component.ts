import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminAIService } from '../../../services/admin-ai.service';

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ai-assistant.component.html',
  styleUrl: './ai-assistant.component.css'
})
export class AiAssistantComponent {
  chatQuery = '';
  isLoading = false;
  messages: { role: 'user' | 'ai'; text: string; time: Date }[] = [];

  quickPrompts = [
    'Show me users with highest expenses',
    'Who has not logged in this month?',
    'What is the average expense per user?',
    'How can I improve user engagement?'
  ];

  constructor(private aiService: AdminAIService) {}

  sendQuery(prompt?: string): void {
    const query = (prompt ?? this.chatQuery).trim();
    if (!query || this.isLoading) return;

    this.messages.push({ role: 'user', text: query, time: new Date() });
    this.chatQuery = '';
    this.isLoading = true;

    this.aiService.askAI(query, {}).subscribe({
      next: (res) => {
        this.messages.push({
          role: 'ai',
          text: res?.response || 'No response received.',
          time: new Date()
        });
        this.isLoading = false;
      },
      error: () => {
        this.messages.push({
          role: 'ai',
          text: 'Unable to reach AI service. Please ensure the backend is running.',
          time: new Date()
        });
        this.isLoading = false;
      }
    });
  }
}
