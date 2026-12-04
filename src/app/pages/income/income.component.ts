import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IncomeService } from '../../services/income.service';

interface Income {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  notes?: string;
}

@Component({
  selector: 'app-income',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './income.component.html',
  styleUrls: ['./income.component.css']
})
export class IncomeComponent implements OnInit {
  incomes: Income[] = [];
  filteredIncomes: Income[] = [];
  searchQuery: string = '';
  selectedCategory: string = 'all';
  currentPage: number = 1;
  itemsPerPage: number = 10;
  isSaving = false;

  newIncome: Income = this.emptyIncome();

  constructor(private incomeService: IncomeService) {}

  private emptyIncome(): Income {
    return {
      id: '',
      title: '',
      amount: 0,
      category: '',
      date: new Date().toISOString().split('T')[0]
    };
  }

  private mapEntry(entry: any): Income {
    return {
      id: entry._id || entry.id,
      title: entry.title,
      amount: Number(entry.amount) || 0,
      category: entry.category || 'other',
      date: entry.date ? String(entry.date).split('T')[0] : '',
      notes: entry.notes || ''
    };
  }

  goToDashboard() {
    window.history.back();
  }

  formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateString;
    }
  }

  getDayOfWeek(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', { weekday: 'long' });
    } catch {
      return '';
    }
  }

  get totalIncome(): number {
    return this.incomes.reduce((sum, income) => sum + income.amount, 0);
  }

  get isEditing(): boolean {
    return !!this.newIncome.id;
  }

  ngOnInit() {
    if (typeof localStorage === 'undefined') return;
    this.loadIncomes();
  }

  loadIncomes() {
    this.incomeService.getIncomeEntries().subscribe({
      next: (entries) => {
        this.incomes = (entries || []).map(entry => this.mapEntry(entry));
        this.filterIncomes();
      },
      error: (err) => {
        console.error('Error loading incomes:', err);
        this.incomes = [];
        this.filteredIncomes = [];
        alert('Could not load your income. Please login again and retry.');
      }
    });
  }

  addIncome() {
    if (!this.newIncome.title || !this.newIncome.amount || !this.newIncome.category) {
      alert('Please fill all required fields (Source, Amount, and Category)');
      return;
    }

    const payload = {
      title: this.newIncome.title,
      amount: Number(this.newIncome.amount),
      category: this.newIncome.category,
      date: this.newIncome.date || new Date().toISOString().split('T')[0],
      notes: this.newIncome.notes || ''
    };

    this.isSaving = true;
    const request = this.newIncome.id
      ? this.incomeService.updateIncomeEntry(this.newIncome.id, payload)
      : this.incomeService.addIncomeEntry(payload);

    request.subscribe({
      next: () => {
        this.isSaving = false;
        this.resetForm();
        this.loadIncomes();
      },
      error: (err) => {
        this.isSaving = false;
        console.error('Error saving income:', err);
        alert('Failed to save income for this account.');
      }
    });
  }

  resetForm() {
    this.newIncome = this.emptyIncome();
  }

  editIncome(income: Income) {
    this.newIncome = { ...income };
    setTimeout(() => {
      document.querySelector('.add-income-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }, 100);
  }

  deleteIncome(income: Income) {
    if (!confirm(`Are you sure you want to delete "${income.title}"?`)) {
      return;
    }

    this.incomeService.deleteIncomeEntry(income.id).subscribe({
      next: () => this.loadIncomes(),
      error: (err) => {
        console.error('Error deleting income:', err);
        alert('Failed to delete income.');
      }
    });
  }

  filterIncomes() {
    let filtered = this.incomes;

    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(income =>
        income.title.toLowerCase().includes(query) ||
        (income.notes && income.notes.toLowerCase().includes(query))
      );
    }

    if (this.selectedCategory !== 'all') {
      filtered = filtered.filter(income => income.category === this.selectedCategory);
    }

    this.filteredIncomes = filtered;
    this.currentPage = 1;
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage * this.itemsPerPage < this.incomes.length) {
      this.currentPage++;
    }
  }

  clearAllData() {
    if (!confirm('Are you sure you want to clear ALL income data for this account? This cannot be undone!')) {
      return;
    }

    this.incomeService.clearIncomeEntries().subscribe({
      next: () => {
        this.incomes = [];
        this.filteredIncomes = [];
        this.searchQuery = '';
        this.selectedCategory = 'all';
      },
      error: (err) => {
        console.error('Error clearing incomes:', err);
        alert('Failed to clear income data.');
      }
    });
  }

  exportData() {
    const dataStr = JSON.stringify(this.incomes, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = window.URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `income-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  importData(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const importedData = JSON.parse(e.target.result);
        if (!Array.isArray(importedData)) {
          alert('Invalid data format. Expected an array of income records.');
          return;
        }

        let pending = importedData.length;
        if (pending === 0) {
          alert('No income records found in that file.');
          return;
        }

        importedData.forEach((item: any) => {
          this.incomeService.addIncomeEntry({
            title: item.title,
            amount: Number(item.amount) || 0,
            category: item.category || 'other',
            date: item.date || new Date().toISOString().split('T')[0],
            notes: item.notes || ''
          }).subscribe({
            next: () => {
              pending -= 1;
              if (pending === 0) this.loadIncomes();
            },
            error: () => {
              pending -= 1;
              if (pending === 0) this.loadIncomes();
            }
          });
        });
      } catch {
        alert('Error parsing JSON file. Please check the file format.');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  }
}
