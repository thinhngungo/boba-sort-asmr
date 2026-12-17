import React, { useEffect, useState } from 'react';
import { Sparkles, Volume2, X } from 'lucide-react';
import { SimulatedAdRequest } from '../services/adService';

interface AdOverlayProps {
  request: SimulatedAdRequest | null;
}

export const AdOverlay: React.FC<AdOverlayProps> = ({ request }) => {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!request) return;
    setRemaining(request.durationSec);
    const interval = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [request]);

  if (!request) return null;

  const isRewarded = request.type === 'rewarded';
  const canClaim = remaining === 0;

  return (
    <div className="modal-backdrop modal-backdrop--ad" role="dialog" aria-modal="true">
      <div className="ad-sim-card">
        <div className="ad-sim-topbar">
          <span className="ad-sim-badge">
            {isRewarded ? 'REWARDED AD PREVIEW' : 'INTERSTITIAL AD PREVIEW'}
          </span>
          {canClaim ? (
            <button
              type="button"
              className="ad-sim-close"
              onClick={() => request.resolve(true)}
            >
              <X size={16} />
              <span>{isRewarded ? 'Claim Reward' : 'Close'}</span>
            </button>
          ) : (
            <span className="ad-sim-timer">
              {isRewarded ? `Reward in ${remaining}s` : `Skip in ${remaining}s`}
            </span>
          )}
        </div>

        <div className="ad-sim-creative">
          <div className="ad-sim-icon">
            <Sparkles size={34} />
          </div>
          <h3>AdMob iOS Test Creative</h3>
          <p className="ad-sim-placement">Placement: {request.placement}</p>
          <p className="ad-sim-note">
            In your iOS App Store build, this slot renders a real Google AdMob{' '}
            {isRewarded ? 'Rewarded Video' : 'Interstitial'} ad.
          </p>
          <div className="ad-sim-footer-meta">
            <span>
              <Volume2 size={14} /> Simulating US Tier-1 eCPM (
              {isRewarded ? '$32' : '$16'})
            </span>
          </div>
        </div>

        {isRewarded && !canClaim && (
          <button
            type="button"
            className="ad-sim-cancel-link"
            onClick={() => request.resolve(false)}
          >
            Close early (forfeit reward)
          </button>
        )}
      </div>
    </div>
  );
};
