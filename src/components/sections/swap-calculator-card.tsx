"use client";

import Image from "next/image";

const SwapCalculatorCard = () => {
  const quickSelectPercentages = ["25%", "50%", "75%", "Max"];

  return (
    <div className="w-full max-w-[486px] mx-auto pb-10">
      <div className="flex flex-col items-center justify-center w-full h-full gap-2 p-3 mt-10 transition-all duration-700 ease-in-out bg-[#1417191A] rounded-3xl backdrop-blur-[15px]">
        {/* Send From Card */}
        <div className="flex flex-col w-full gap-4 p-4 font-poly-sans bg-white rounded-20px md:w-[462px] group">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-4 h-auto min-h-[100px]">
              <h2 className="text-[#575B5C] text-base font-normal h-[19px] leading-none tracking-[0%]">
                Send From
              </h2>
              <input
                id="from-amount"
                placeholder="0"
                className="p-0 m-0 h-[42px] max-w-[100px] bg-transparent text-off-black font-poly-sans text-[42px] leading-[42px] tracking-[-2%] outline-none placeholder:text-[#a0a6a9] md:max-w-[212px]"
              />
              <div className="flex items-center h-[15px] gap-1 text-sm leading-none">
                <span className="h-[10px] whitespace-nowrap text-[10px] font-normal leading-[10px] text-[#575B5C]">
                  ~$0
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-4 shrink-0 h-auto min-h-[100px]">
              <div className="flex gap-1 transition-opacity duration-200 opacity-0 group-hover:opacity-100">
                {quickSelectPercentages.map((p) => (
                  <button
                    key={p}
                    className="flex items-center justify-center w-[37px] h-6 px-1.5 text-xs text-center text-off-black transition-colors border rounded-full cursor-pointer border-black/[.10] hover:bg-black/[.05]"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="relative">
                <div className="flex items-center w-[115px] h-36px shrink-0 gap-1 p-1 bg-[#F4F6F9] rounded-20px border border-[#1417191A]">
                  <div className="flex items-center gap-1.5">
                    <Image
                      src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/1763033127445-1hnassfp5x7-4.svg"
                      alt="Solana"
                      width={28}
                      height={28}
                    />
                    <div className="w-[49px] font-poly-sans text-sm font-normal text-[#45494C]">
                      SOL
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-black/[.08]">
            <h2 className="mb-2 text-sm font-normal leading-none text-[#575B5C]">
              Recipient Address
            </h2>
            <input
              placeholder="Enter Solana address..."
              className="w-full px-4 py-3 text-sm text-off-black bg-[#F4F6F9] rounded-2xl font-poly-sans outline-none placeholder:text-[#a0a6a9]"
            />
          </div>

          <div className="flex flex-col items-center justify-between gap-4 pt-4 border-t border-black/[.08] md:flex-row md:gap-0">
            <h2 className="text-base font-normal leading-none tracking-normal font-poly-sans text-[#575B5C]">
              Fee (est.)
            </h2>
            <div className="flex gap-1">
              <button className="flex items-center justify-center h-8 px-2.5 text-xs font-normal text-off-black transition-colors border border-transparent rounded-full cursor-pointer bg-accent-kiwi-pulp font-poly-sans">
                30%
              </button>
              <button className="flex items-center justify-center h-8 px-2.5 text-xs font-normal text-off-black transition-colors bg-[#F4F6F9] border rounded-full cursor-pointer border-black/[.10] hover:border-accent-kiwi-pulp hover:ring-1 hover:ring-accent-kiwi-pulp font-poly-sans">
                100%
              </button>
              <button className="flex items-center justify-center h-8 px-2.5 text-xs font-normal text-off-black transition-colors bg-[#F4F6F9] border rounded-full cursor-pointer border-black/[.10] hover:border-accent-kiwi-pulp hover:ring-1 hover:ring-accent-kiwi-pulp font-poly-sans">
                90%
              </button>
              <button className="flex items-center justify-center h-8 px-2.5 text-xs font-normal text-off-black transition-colors border border-transparent rounded-full cursor-pointer bg-accent-kiwi-pulp font-poly-sans">
                30%
              </button>
              <button className="flex items-center justify-center h-8 px-2.5 text-xs font-normal text-off-black transition-colors bg-[#F4F6F9] border rounded-full cursor-pointer border-black/[.10] hover:border-accent-kiwi-pulp hover:ring-1 hover:ring-accent-kiwi-pulp font-poly-sans">
                40%
              </button>
              <button className="flex items-center justify-center h-8 px-2.5 text-xs font-normal text-off-black transition-colors bg-[#F4F6F9] border rounded-full cursor-pointer border-black/[.10] hover:border-accent-kiwi-pulp hover:ring-1 hover:ring-accent-kiwi-pulp font-poly-sans">
                50%
              </button>
            </div>
          </div>
        </div>

        {/* Swap Button */}
        <button
          aria-label="Switch swap direction"
          className="z-10 flex items-center justify-center w-10 h-10 -my-1 transition-colors bg-white border border-[#1417191A] rounded-full cursor-pointer hover:bg-[#F4F6F9]"
        >
          <Image
            src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/images/images_3.png"
            alt="Switch to Swap"
            width={20}
            height={20}
            className="object-contain"
          />
        </button>

        {/* To Card */}
        <div className="w-full h-auto min-h-[129px] pt-4 pr-4 pb-[18px] pl-4 font-poly-sans bg-white rounded-20px md:w-[462px] group">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-4 h-[100px]">
              <h2 className="text-[#575B5C] text-base leading-none h-[19px] tracking-[0%]">
                To
              </h2>
              <input
                id="to-amount"
                placeholder="0"
                className="flex items-center w-full max-w-[212px] p-0 m-0 overflow-visible h-[42px] bg-transparent text-off-black font-poly-sans text-[42px] leading-[42px] tracking-[-2%] outline-none placeholder:text-[#a0a6a9]"
              />
              <div className="flex items-center gap-1 text-sm leading-none h-[15px]">
                <span className="h-[10px] text-sm whitespace-nowrap text-[#575B5C]">
                  You will send
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end justify-end h-[100px] gap-4 shrink-0">
              <div className="flex items-center w-[90px] h-36px shrink-0 gap-1.5 p-1 bg-white border border-[#1417191A] rounded-20px">
                <Image
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/USDC-11-5.svg"
                  alt="USDC"
                  width={28}
                  height={28}
                />
                <span className="text-base font-normal text-left font-poly-sans text-[#45494C]">
                  USDC
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Button */}
        <button
          disabled
          className="w-full px-6 py-4 mt-2 text-base font-normal text-off-black transition-colors border bg-accent-kiwi-pulp rounded-20px font-poly-sans border-[#1417191A] hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Connect Wallet First
        </button>
      </div>
    </div>
  );
};

export default SwapCalculatorCard;