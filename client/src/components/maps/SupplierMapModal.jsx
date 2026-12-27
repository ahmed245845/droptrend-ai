import React, { useState, useEffect } from 'react';
import { fetchSupplierLocationApi } from '../../services/api';
import { MapPinIcon, XIcon, ExternalLinkIcon, AlertTriangleIcon } from '../common/Icons.jsx';

export default function SupplierMapModal({ supplierId, supplierName, onClose }) {
  const [loading, setLoading] = useState(true);
  const [locationData, setLocationData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  useEffect(() => {
    async function loadLocation() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchSupplierLocationApi(supplierId);
        setLocationData(res.data);
      } catch (err) {
        setError(err.message || 'Failed to load supplier geolocation');
      } finally {
        setLoading(false);
      }
    }

    if (supplierId) {
      loadLocation();
    }
  }, [supplierId]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-[#E2E8F0] overflow-hidden flex flex-col dt-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Light Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex justify-between items-center gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#0F9F79] border border-[#A7F3D0]">
                <MapPinIcon className="w-3.5 h-3.5" />
                Supplier Location
              </span>
              <span className="text-xs text-[#64748B] tabular-nums">ID #{supplierId}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-[#172033]">
              {supplierName || locationData?.name || 'Supplier Location'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close supplier map"
            className="text-[#64748B] hover:text-[#172033] p-2 rounded-lg hover:bg-[#E2E8F0]/70 transition"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {loading && (
            <div className="py-16 text-center space-y-3">
              <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#2563EB] border-t-transparent" />
              <p className="text-sm text-[#64748B] font-medium">Resolving supplier coordinates...</p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#DC2626] text-sm flex items-center gap-2">
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && locationData && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                <div>
                  <div className="text-[11px] font-medium text-[#64748B]">Country</div>
                  <div className="font-semibold text-[#172033] mt-0.5">{locationData.country || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-[#64748B]">City</div>
                  <div className="font-semibold text-[#172033] mt-0.5">{locationData.city || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-[#64748B]">Coordinates</div>
                  <div className="text-xs font-medium text-[#172033] mt-1 tabular-nums">
                    {locationData.has_coordinates
                      ? `${locationData.latitude}, ${locationData.longitude}`
                      : 'Unavailable'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-[#64748B]">Provider</div>
                  <div className="font-semibold text-[#2563EB] capitalize mt-0.5">
                    {locationData.map_provider || 'OpenStreetMap'}
                  </div>
                </div>
              </div>

              {locationData.has_coordinates ? (
                <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <iframe
                    title="Supplier Location Map"
                    width="100%"
                    height="320"
                    frameBorder="0"
                    scrolling="no"
                    marginHeight="0"
                    marginWidth="0"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${locationData.longitude - 0.05}%2C${locationData.latitude - 0.05}%2C${locationData.longitude + 0.05}%2C${locationData.latitude + 0.05}&amp;layer=mapnik&amp;marker=${locationData.latitude}%2C${locationData.longitude}`}
                    className="w-full"
                  />
                  <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap justify-between items-center gap-2 text-xs">
                    <span className="text-[#64748B] tabular-nums">
                      Pin: {locationData.latitude}, {locationData.longitude} ({locationData.city}, {locationData.country})
                    </span>
                    <a
                      href={locationData.open_street_map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2563EB] hover:text-[#1D4ED8] font-semibold inline-flex items-center gap-1"
                    >
                      Open Full Map
                      <ExternalLinkIcon className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center bg-[#FFFBEB] rounded-xl border border-[#FDE68A] space-y-2">
                  <div className="w-11 h-11 bg-white border border-[#FDE68A] text-[#D97706] rounded-xl flex items-center justify-center mx-auto">
                    <MapPinIcon className="w-5 h-5" />
                  </div>
                  <h4 className="font-display font-bold text-[#92400E] text-sm">
                    Geographic Coordinates Not Configured
                  </h4>
                  <p className="text-xs text-[#B45309] max-w-sm mx-auto leading-relaxed">
                    {locationData.name} does not have GPS coordinates registered yet. Operations are listed in{' '}
                    {locationData.city ? `${locationData.city}, ` : ''}{locationData.country}.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-[#F1F5F9] text-[#172033] border border-[#E2E8F0] rounded-xl text-xs font-semibold transition"
          >
            Close Map
          </button>
        </div>
      </div>
    </div>
  );
}
