import React, { useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { TabId } from './types/shop';
import { useShopStore } from './store/useShopStore';
import { AmbientBackground } from './components/AmbientBackground';
import { BottomNav } from './components/BottomNav';
import { HomeScreen } from './components/HomeScreen';
import { TransactionsScreen } from './components/TransactionsScreen';
import { NewBillScreen } from './components/NewBillScreen';
import { LedgerScreen } from './components/LedgerScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { PinLockOverlay } from './components/PinLockOverlay';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const store = useShopStore();
  const [isLocked, setIsLocked] = useState<boolean>(
    () => Boolean(store.settings.pinEnabled && store.settings.pinCode.length === 4)
  );

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh relative text-slate-900 dark:text-slate-100">
        <AmbientBackground bgStyle={store.settings.bgStyle} />

        {isLocked && store.settings.pinEnabled && store.settings.pinCode.length === 4 && (
          <PinLockOverlay
            shopName={store.settings.shopName}
            expectedPin={store.settings.pinCode}
            onUnlock={() => setIsLocked(false)}
          />
        )}

        {/* Centered Responsive Container (sleek mobile-first + spacious desktop layout) */}
        <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-7 pb-28">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'home' && (
                <HomeScreen
                  settings={store.settings}
                  notes={store.notes}
                  onAddNote={store.addNote}
                  onToggleNote={store.toggleNote}
                  onDeleteNote={store.deleteNote}
                  onClearCompletedNotes={store.clearCompletedNotes}
                  onUpdateCity={(weatherCity) => store.updateSettings({ weatherCity })}
                />
              )}

              {activeTab === 'transactions' && (
                <TransactionsScreen
                  settings={store.settings}
                  transactions={store.transactions}
                  onMarkPaid={store.markTransactionPaid}
                  onMarkReceiptPrinted={store.markReceiptPrinted}
                  onDeleteTransaction={store.deleteTransaction}
                  onOpenNewBill={() => handleSelectTab('new-bill')}
                />
              )}

              {activeTab === 'new-bill' && (
                <NewBillScreen
                  settings={store.settings}
                  parties={store.parties}
                  products={store.products}
                  nextCustomerCode={store.nextCustomerCode}
                  onAddParty={store.addParty}
                  onCreateTransaction={store.createTransaction}
                  onSuccessNavigate={() => handleSelectTab('transactions')}
                />
              )}

              {activeTab === 'ledger' && (
                <LedgerScreen
                  settings={store.settings}
                  parties={store.parties}
                  transactions={store.transactions}
                  nextCustomerCode={store.nextCustomerCode}
                  onAddParty={store.addParty}
                  onAddPartyEntry={store.addPartyEntry}
                  onDeleteParty={store.deleteParty}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsScreen
                  settings={store.settings}
                  products={store.products}
                  parties={store.parties}
                  onUpdateSettings={store.updateSettings}
                  onToggleTheme={store.toggleTheme}
                  onAddProduct={store.addProduct}
                  onUpdateProduct={store.updateProduct}
                  onDeleteProduct={store.deleteProduct}
                  onUpdateParty={store.updateParty}
                  onExportData={store.exportAllData}
                  onImportData={store.importAllData}
                  onResetDemoData={store.resetToDemoData}
                  onClearAllData={store.clearAllBusinessData}
                  onLockNow={() => setIsLocked(true)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
      </div>
    </MotionConfig>
  );
}
