"use client";

import React, { useState, useEffect, useCallback } from "react";
import { SubHeader } from "@/components/ui/SubHeader";
import { useAuthStore } from "@/lib/auth/store";
import { useToast } from "@/components/ui/Toast";
import {
  getMerchantUpiList,
  addMerchantUpi,
  updateMerchantUpi,
  deleteMerchantUpi,
  normalizeUpiList,
  isUpiSuccessResponse,
  extractUpiFromResponse,
} from "@/features/qrcode/api";
import { EmptyUpiState } from "@/features/qrcode/components/EmptyUpiState";
import { QrCodeCard } from "@/features/qrcode/components/QrCodeCard";
import { AddUpiBottomSheet } from "@/features/qrcode/components/AddUpiBottomSheet";
import { DeleteUpiModal } from "@/features/qrcode/components/DeleteUpiModal";

export default function QrCodePage() {
  const merchant = useAuthStore((s) => s.merchant);
  const merchantName = merchant?.name || merchant?.shopName || "EG Merchant";
  const toast = useToast((t) => t.show);

  const [upiList, setUpiList] = useState([]);
  const [selectedUpiId, setSelectedUpiId] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);

  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState(null);

  const fetchUpiList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMerchantUpiList();
      const list = normalizeUpiList(res);
      setUpiList(list);

      if (list.length > 0) {
        setSelectedUpiId((prevId) => {
          const exists = list.some((item) => item.id === prevId);
          if (exists) return prevId;
          const primaryItem = list.find((item) => item.isPrimary) || list[0];
          return primaryItem.id;
        });
      } else {
        setSelectedUpiId("");
      }
    } catch (err) {
      console.error("fetchUpiList error:", err);
      toast(err?.message || "Failed to load UPI IDs");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchUpiList();
  }, [fetchUpiList]);

  const handleSelectUpi = (id) => {
    setSelectedUpiId(id);
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setIsBottomSheetOpen(true);
  };

  const handleOpenEditModal = (item) => {
    const target = item || upiList.find((u) => u.id === selectedUpiId) || upiList[0];
    if (!target) return;
    setEditingItem(target);
    setIsBottomSheetOpen(true);
  };

  const handleOpenDeleteModal = (item) => {
    const target = item || upiList.find((u) => u.id === selectedUpiId) || upiList[0];
    if (!target) return;
    setDeletingItem(target);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async (item) => {
    try {
      const res = await deleteMerchantUpi({ id: item.id });
      if (isUpiSuccessResponse(res)) {
        toast(res?.message || "UPI ID deleted successfully");
        setIsDeleteModalOpen(false);
        setDeletingItem(null);
        await fetchUpiList();
      } else {
        toast(res?.message || res?.error || "Failed to delete UPI ID");
      }
    } catch (err) {
      console.error("deleteMerchantUpi error:", err);
      toast(err?.message || "Failed to delete UPI ID");
    }
  };

  const handleSaveUpi = async (newUpiId, itemBeingEdited, isPrimary = 0) => {
    try {
      if (itemBeingEdited) {
        const res = await updateMerchantUpi({
          upi_id: newUpiId,
          id: itemBeingEdited.id,
          old_upi_id: itemBeingEdited.upiId,
          is_primary: isPrimary,
        });

        const isOk = isUpiSuccessResponse(res);

        if (isOk) {
          toast(res?.message || "UPI ID updated successfully");
          const extracted = extractUpiFromResponse(res);
          if (extracted?.id) {
            setSelectedUpiId(extracted.id);
          }
          await fetchUpiList();
          return { success: true };
        } else {
          return {
            success: false,
            message: res?.message || res?.error || "Failed to update UPI ID",
          };
        }
      } else {
        const res = await addMerchantUpi({
          upi_id: newUpiId,
          is_primary: isPrimary,
        });

        const isOk = isUpiSuccessResponse(res);

        if (isOk) {
          toast(res?.message || "UPI ID added successfully");
          const extracted = extractUpiFromResponse(res);
          if (extracted?.id) {
            setSelectedUpiId(extracted.id);
          }
          await fetchUpiList();
          return { success: true };
        } else {
          return {
            success: false,
            message: res?.message || res?.error || "Failed to add UPI ID",
          };
        }
      }
    } catch (err) {
      console.error("handleSaveUpi error:", err);
      return {
        success: false,
        message: err?.message || "Network error. Please try again.",
      };
    }
  };

  return (
    <>
      <SubHeader title="Receive Payment" showImg={false} backHref="/" />

      <div className="p-4 flex flex-col gap-3.5">
        {loading ? (
          /* Initial loading state while /getMerchantUpiList is fetching */
          <div className="flex h-[320px] w-full flex-col items-center justify-center rounded-3xl border border-border bg-surface p-6 shadow-xs mt-2">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-primary border-t-transparent" />
            <span className="mt-3 text-[13px] font-medium text-text-2">
              Loading your UPI details...
            </span>
          </div>
        ) : upiList.length === 0 ? (
          <div className="mt-2">
            <EmptyUpiState onAddUpi={handleOpenAddModal} />
          </div>
        ) : (
         
          <>
            <div className="flex items-center justify-end px-1">
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="flex items-center gap-1 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-[12.5px] font-bold text-primary hover:bg-primary/20 active:scale-[0.98] transition cursor-pointer"
              >
                <span className="text-base leading-none font-extrabold">+</span>
                <span>Add UPI ID</span>
              </button>
            </div>

            <QrCodeCard
              upiList={upiList}
              selectedId={selectedUpiId}
              onSelectUpi={handleSelectUpi}
              merchantName={merchantName}
              amount={amount}
              onAmountChange={setAmount}
              onEditUpi={handleOpenEditModal}
              onDeleteUpi={handleOpenDeleteModal}
              onToast={toast}
            />
          </>
        )}
      </div>

      <AddUpiBottomSheet
        isOpen={isBottomSheetOpen}
        onClose={() => {
          setIsBottomSheetOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveUpi}
        existingList={upiList}
        editingItem={editingItem}
      />

      <DeleteUpiModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeletingItem(null);
        }}
        onConfirm={handleConfirmDelete}
        upiItem={deletingItem}
      />
    </>
  );
}
