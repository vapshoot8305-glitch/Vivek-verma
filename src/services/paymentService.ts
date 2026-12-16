import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { PaymentGateway } from '../types';

class PaymentService {
  private activeGateway: PaymentGateway | null = null;
  private unsubscriber: (() => void) | null = null;
  private authUnsubscriber: (() => void) | null = null;

  constructor() {
    this.init();
  }

  private init() {
    this.authUnsubscriber = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        this.activeGateway = null;
        return;
      }

      this.fetchGatewayFromServer().catch(() => {});
    });
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await auth.currentUser?.getIdToken().catch(() => null);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private async fetchGatewayFromServer(): Promise<PaymentGateway | null> {
    if (!auth.currentUser) return null;
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/payment/active-gateway', { headers });
      if (res.ok) {
        const data = await res.json();
        if (data.gateway) {
          this.activeGateway = data.gateway as PaymentGateway;
          return this.activeGateway;
        }
      }
    } catch {
      // Fallback handled below
    }
    return null;
  }

  public getActiveGateway(): PaymentGateway | null {
    return this.activeGateway;
  }

  public async getActiveGatewayAsync(): Promise<PaymentGateway | null> {
    if (this.activeGateway) return this.activeGateway;
    if (!auth.currentUser) return null;

    const serverGateway = await this.fetchGatewayFromServer();
    if (serverGateway) return serverGateway;

    try {
      const q = query(collection(db, 'paymentSettings'), where('isActive', '==', true));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const data = snap.docs[0].data() as PaymentGateway;
        this.activeGateway = { ...data, id: snap.docs[0].id };
        return this.activeGateway;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'paymentSettings');
    }

    return null;
  }

  // Unified payment initiation method
  public async initiateDeposit(amount: number, userId: string) {
    const gateway = await this.getActiveGatewayAsync();
    
    if (!gateway) {
      throw new Error('No active payment gateway configured. Please contact support.');
    }

    // Logic for different gateways
    switch (gateway.id) {
      case 'razorpay':
        return this.initRazorpay(amount, userId, gateway);
      case 'cashfree':
        return this.initCashfree(amount, userId, gateway);
      case 'transupi':
      case 'zapupi':
        return this.initUPIGateway(amount, userId, gateway);
      default:
        return this.initCustomGateway(amount, userId, gateway);
    }
  }

  private async initRazorpay(amount: number, userId: string, config: PaymentGateway) {
    return { type: 'razorpay', amount, config };
  }

  private async initCashfree(amount: number, userId: string, config: PaymentGateway) {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/cashfree/create-order', {
        method: 'POST',
        headers,
        body: JSON.stringify({ amount, userId })
      });

      if (!res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const error = await res.json();
          throw new Error(error.error || error.message || 'Payment gateway initialization failed');
        } else {
          const text = await res.text();
          throw new Error(`Server error (${res.status}): ${text.slice(0, 100)}...`);
        }
      }

      const order = await res.json();
      
      const cashfree = (window as any).Cashfree({
        mode: config.isProduction === false ? 'sandbox' : 'production'
      });

      return cashfree.checkout({
        paymentSessionId: order.payment_session_id,
        redirectTarget: "_self" 
      });
    } catch (error) {
      console.error('Cashfree Error:', error);
      throw error;
    }
  }

  private async initUPIGateway(amount: number, userId: string, config: PaymentGateway) {
    if (config.id === 'zapupi') {
      try {
        const headers = await this.getAuthHeaders();
        const res = await fetch('/api/zapupi/create-order', {
          method: 'POST',
          headers,
          body: JSON.stringify({ amount, userId })
        });

        if (!res.ok) {
          const contentType = res.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const error = await res.json();
            throw new Error(error.error || error.message || 'ZapUPI initialization failed');
          } else {
            const text = await res.text();
            throw new Error(`Server error (${res.status}): ${text.slice(0, 100)}...`);
          }
        }

        const data = await res.json();
        return { type: 'zapupi', amount, config, ...data };
      } catch (error) {
        console.error('ZapUPI Error:', error);
        throw error;
      }
    }
    
    console.log(`Initiating ${config.name} payment...`, { amount, userId, upi: config.upiId });
    return { type: 'upi', amount, config };
  }

  private async initCustomGateway(amount: number, userId: string, config: PaymentGateway) {
    console.log('Initiating Custom Gateway payment...', { amount, userId });
    return { type: 'custom', amount, config };
  }

  public dispose() {
    if (this.unsubscriber) {
      this.unsubscriber();
      this.unsubscriber = null;
    }
    if (this.authUnsubscriber) {
      this.authUnsubscriber();
      this.authUnsubscriber = null;
    }
  }
}

export const paymentService = new PaymentService();
