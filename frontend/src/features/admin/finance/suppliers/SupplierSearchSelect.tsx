import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import type { Supplier } from '../../../../lib/types/finance';

interface SupplierSearchSelectProps {
  suppliers: Supplier[];
  value: number;
  onChange: (supplierId: number) => void;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
}

const formatCategory = (category: string) =>
  category.replace(/_/g, ' ').toUpperCase();

export const SupplierSearchSelect: React.FC<SupplierSearchSelectProps> = ({
  suppliers,
  value,
  onChange,
  placeholder = 'Select a supplier...',
  id,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === value) || null,
    [suppliers, value]
  );

  const filteredSuppliers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return suppliers;

    return suppliers.filter((s) => {
      const name = s.name.toLowerCase();
      const category = s.category.replace(/_/g, ' ').toLowerCase();
      const rawCategory = s.category.toLowerCase();
      const code = (s.supplier_code || '').toLowerCase();
      const country = (s.country || '').toLowerCase();

      return (
        name.includes(query) ||
        category.includes(query) ||
        rawCategory.includes(query) ||
        code.includes(query) ||
        country.includes(query)
      );
    });
  }, [suppliers, searchTerm]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Focus search input when opening
  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [isOpen]);

  const openDropdown = () => {
    if (disabled) return;
    const selectedIdx = suppliers.findIndex((s) => s.id === value);
    setSearchTerm('');
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setIsOpen(true);
  };

  const closeDropdown = () => {
    setIsOpen(false);
    setSearchTerm('');
  };

  // Reset highlight when search term changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchTerm]);

  // Keep highlighted option scrolled into view
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const optionEl = listRef.current.querySelector<HTMLElement>(
      `[data-option-index="${highlightedIndex}"]`
    );
    if (optionEl) {
      optionEl.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

  const handleSelect = (supplier: Supplier) => {
    onChange(supplier.id);
    closeDropdown();
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDropdown();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredSuppliers.length > 0 ? (prev + 1) % filteredSuppliers.length : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredSuppliers.length > 0
            ? (prev - 1 + filteredSuppliers.length) % filteredSuppliers.length
            : 0
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredSuppliers[highlightedIndex]) {
          handleSelect(filteredSuppliers[highlightedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        closeDropdown();
        triggerRef.current?.focus();
        break;
      default:
        break;
    }
  };

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => (isOpen ? closeDropdown() : openDropdown())}
        className={`w-full px-3.5 py-2.5 border rounded-xl text-sm bg-white text-left flex items-center justify-between gap-2 transition-all ${
          isOpen
            ? 'border-teal-500 ring-2 ring-teal-500/30'
            : 'border-gray-300 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500'
        } ${disabled ? 'opacity-60 cursor-not-allowed bg-gray-50' : 'cursor-pointer'}`}
      >
        <span className="truncate flex items-center gap-2 min-w-0">
          {selectedSupplier ? (
            <>
              <span className="font-medium text-gray-900 truncate">
                {selectedSupplier.name}
              </span>
              <span className="text-[11px] font-medium text-gray-500 shrink-0">
                ({formatCategory(selectedSupplier.category)})
              </span>
            </>
          ) : (
            <span className="text-gray-400">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-teal-700' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-100 bg-gray-50/70">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search supplier by name, category, or code..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 p-0.5 text-gray-400 hover:text-gray-600 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div
            ref={listRef}
            role="listbox"
            className="max-h-60 overflow-y-auto py-1"
          >
            {filteredSuppliers.length > 0 ? (
              filteredSuppliers.map((supplier, index) => {
                const isSelected = supplier.id === value;
                const isHighlighted = index === highlightedIndex;

                return (
                  <button
                    key={supplier.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-option-index={index}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => handleSelect(supplier)}
                    className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                      isHighlighted
                        ? 'bg-teal-50 text-teal-950'
                        : isSelected
                          ? 'bg-teal-50/50 text-teal-900'
                          : 'text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}>
                          {supplier.name}
                        </span>
                        <span className="text-[11px] text-gray-500 shrink-0">
                          ({formatCategory(supplier.category)})
                        </span>
                      </div>
                      {supplier.supplier_code && (
                        <div className="text-[11px] text-gray-400 font-mono truncate">
                          {supplier.supplier_code}
                          {supplier.country ? ` · ${supplier.country}` : ''}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-teal-700 shrink-0" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-6 text-center text-sm text-gray-500">
                No suppliers found matching &ldquo;{searchTerm}&rdquo;
              </div>
            )}
          </div>

          {/* Footer count */}
          {suppliers.length > 0 && (
            <div className="px-3 py-1.5 border-t border-gray-100 bg-gray-50/60 text-[11px] text-gray-400 flex justify-between">
              <span>
                Showing {filteredSuppliers.length} of {suppliers.length} supplier
                {suppliers.length === 1 ? '' : 's'}
              </span>
              <span>↑↓ navigate · ↵ select</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
