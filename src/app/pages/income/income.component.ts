import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Income {
  id: number;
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
  // Get data from localStorage or use empty array
  incomes: Income[] = this.getIncomesFromStorage();
  
  filteredIncomes: Income[] = [];
  searchQuery: string = '';
  selectedCategory: string = 'all';
  currentPage: number = 1;
  itemsPerPage: number = 10;

  newIncome: Income = {
    id: 0,
    title: '',
    amount: 0,
    category: '',
    date: new Date().toISOString().split('T')[0]
  };

  constructor() {}

  // Get incomes from localStorage
  private getIncomesFromStorage(): Income[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    const storedIncomes = localStorage.getItem('incomes');
    if (storedIncomes) {
      try {
        return JSON.parse(storedIncomes);
      } catch (error) {
        console.error('Error parsing incomes from localStorage:', error);
        return [];
      }
    }
    
    // If no data in localStorage, use default data and save it
    const defaultIncomes: Income[] = [
      {
        id: 1,
        title: 'Monthly Salary',
        amount: 85000,
        category: 'salary',
        date: new Date().toISOString().split('T')[0],
        notes: 'Regular monthly salary from company'
      },
      {
        id: 2,
        title: 'Freelance Project',
        amount: 35000,
        category: 'freelance',
        date: new Date().toISOString().split('T')[0],
        notes: 'Website development for client'
      }
    ];
    
    // Save default data to localStorage
    localStorage.setItem('incomes', JSON.stringify(defaultIncomes));
    return defaultIncomes;
  }

  // Save incomes to localStorage
  private saveIncomesToStorage(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem('incomes', JSON.stringify(this.incomes));
  }

  // ===== BACK TO DASHBOARD LOGIC =====
  goToDashboard() {
    // Option 1: Go back in browser history (recommended)
    window.history.back();
    
    // Option 2: Redirect to specific URL (uncomment if you know the URL)
    // window.location.href = '/dashboard';
    // window.location.href = 'index.html';
    // window.location.href = '/';
    
    // Option 3: Show alert and redirect
    // alert('Redirecting to Dashboard...');
    // setTimeout(() => {
    //   window.location.href = '/dashboard';
    // }, 1000);
  }

  // Format date to display
  formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateString;
    }
  }

  // Get day of week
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

  ngOnInit() {
    this.filteredIncomes = [...this.incomes];
    
    // Auto-save when leaving page
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.saveIncomesToStorage();
      });
    }
  }

  addIncome() {
    if (!this.newIncome.title || !this.newIncome.amount || !this.newIncome.category) {
      alert('Please fill all required fields (Source, Amount, and Category)');
      return;
    }

    // Generate new ID
    const newId = this.incomes.length > 0 ? Math.max(...this.incomes.map(i => i.id)) + 1 : 1;
    
    // Create new income object
    const incomeToAdd: Income = {
      id: newId,
      title: this.newIncome.title,
      amount: Number(this.newIncome.amount),
      category: this.newIncome.category,
      date: this.newIncome.date || new Date().toISOString().split('T')[0],
      notes: this.newIncome.notes
    };
    
    // Add to beginning of array
    this.incomes.unshift(incomeToAdd);
    
    // Save to localStorage
    this.saveIncomesToStorage();
    
    // Update filtered list
    this.filterIncomes();
    
    // Reset form
    this.resetForm();
    
    alert('Income added successfully! Data saved locally.');
  }

  resetForm() {
    this.newIncome = {
      id: 0,
      title: '',
      amount: 0,
      category: '',
      date: new Date().toISOString().split('T')[0],
      notes: ''
    };
  }

  editIncome(income: Income) {
    this.newIncome = {...income};
    // Scroll to form
    setTimeout(() => {
      document.querySelector('.add-income-section')?.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }, 100);
  }

  deleteIncome(income: Income) {
    if (confirm(`Are you sure you want to delete "${income.title}"?`)) {
      // Remove from array
      this.incomes = this.incomes.filter(i => i.id !== income.id);
      
      // Save to localStorage
      this.saveIncomesToStorage();
      
      // Update filtered list
      this.filterIncomes();
      
      alert('Income deleted successfully!');
    }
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

  // Clear all data from localStorage
  clearAllData() {
    if (confirm('⚠️ Are you sure you want to clear ALL income data? This cannot be undone!')) {
      localStorage.removeItem('incomes');
      this.incomes = [];
      this.filteredIncomes = [];
      this.searchQuery = '';
      this.selectedCategory = 'all';
      alert('✅ All data cleared! You can start fresh.');
    }
  }

  // Export data to JSON file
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
    alert('Data exported successfully!');
  }

  // Import data from JSON file
  importData(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const importedData = JSON.parse(e.target.result);
        if (Array.isArray(importedData)) {
          // Generate new IDs for imported data
          const maxId = this.incomes.length > 0 ? Math.max(...this.incomes.map(i => i.id)) : 0;
          importedData.forEach((item, index) => {
            item.id = maxId + index + 1;
            // Ensure date is valid
            if (!item.date) {
              item.date = new Date().toISOString().split('T')[0];
            }
          });
          
          // Add imported data to existing data
          this.incomes = [...importedData, ...this.incomes];
          this.saveIncomesToStorage();
          this.filterIncomes();
          alert(`✅ Successfully imported ${importedData.length} income records!`);
        } else {
          alert('❌ Invalid data format. Expected an array of income records.');
        }
      } catch (error) {
        alert('❌ Error parsing JSON file. Please check the file format.');
      }
      // Reset file input
      event.target.value = '';
    };
    reader.readAsText(file);
  }
}