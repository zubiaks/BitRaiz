"use client";

type RedeemRewardButtonProps = {
  className: string;
  disabled: boolean;
  label: string;
  rewardId: string;
  cost: number;
  type: string;
  packId?: string;
};

type RedeemWindow = Window & {
  redeemReward: (
    id: string,
    cost: number,
    type: string,
    packId?: string,
  ) => void;
};

export default function RedeemRewardButton({
  className,
  disabled,
  label,
  rewardId,
  cost,
  type,
  packId,
}: RedeemRewardButtonProps) {
  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      onClick={() =>
        (window as unknown as RedeemWindow).redeemReward(
          rewardId,
          cost,
          type,
          packId,
        )
      }
    >
      {label}
    </button>
  );
}