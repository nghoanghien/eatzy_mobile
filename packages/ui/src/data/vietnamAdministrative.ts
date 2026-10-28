export type Province = { code: string; name: string; type?: string };
export type District = { code: string; name: string; type?: string };
export type Ward = { code: string; name: string; type?: string };

export const vietnamAdministrative: {
  provinces: Province[];
  districts: Record<string, District[]>;
  wards: Record<string, Ward[]>;
} = {
  provinces: [
    { code: "01", name: "Thành phố Hà Nội", type: "Thành phố Trung ương" },
    { code: "79", name: "Thành phố Hồ Chí Minh", type: "Thành phố Trung ương" },
    { code: "48", name: "Thành phố Đà Nẵng", type: "Thành phố Trung ương" },
    { code: "31", name: "Thành phố Hải Phòng", type: "Thành phố Trung ương" },
    { code: "92", name: "Thành phố Cần Thơ", type: "Thành phố Trung ương" },
    { code: "89", name: "Tỉnh An Giang", type: "Tỉnh" },
    { code: "77", name: "Tỉnh Bà Rịa - Vũng Tàu", type: "Tỉnh" },
    { code: "24", name: "Tỉnh Bắc Giang", type: "Tỉnh" },
    { code: "06", name: "Tỉnh Bắc Kạn", type: "Tỉnh" },
    { code: "27", name: "Tỉnh Bắc Ninh", type: "Tỉnh" },
    { code: "02", name: "Tỉnh Hà Giang", type: "Tỉnh" },
    { code: "04", name: "Tỉnh Cao Bằng", type: "Tỉnh" },
    { code: "68", name: "Tỉnh Lâm Đồng", type: "Tỉnh" },
    { code: "56", name: "Tỉnh Khánh Hòa", type: "Tỉnh" },
    { code: "74", name: "Tỉnh Bình Dương", type: "Tỉnh" },
    { code: "75", name: "Tỉnh Đồng Nai", type: "Tỉnh" },
  ],
  districts: {
    "01": [
      { code: "001", name: "Quận Ba Đình", type: "Quận" },
      { code: "002", name: "Quận Hoàn Kiếm", type: "Quận" },
      { code: "003", name: "Quận Tây Hồ", type: "Quận" },
      { code: "005", name: "Quận Cầu Giấy", type: "Quận" },
      { code: "006", name: "Quận Đống Đa", type: "Quận" },
    ],
    "79": [
      { code: "760", name: "Quận 1", type: "Quận" },
      { code: "767", name: "Thành phố Thủ Đức", type: "Thành phố" },
      { code: "776", name: "Quận 7", type: "Quận" },
      { code: "770", name: "Quận 3", type: "Quận" },
      { code: "771", name: "Quận 10", type: "Quận" },
      { code: "778", name: "Quận Bình Thạnh", type: "Quận" },
    ],
    "48": [
      { code: "492", name: "Quận Hải Châu", type: "Quận" },
      { code: "493", name: "Quận Sơn Trà", type: "Quận" },
      { code: "494", name: "Quận Ngũ Hành Sơn", type: "Quận" },
    ],
    "24": [
      { code: "213", name: "Thành phố Bắc Giang", type: "Thành phố" },
      { code: "218", name: "Huyện Lục Nam", type: "Huyện" },
    ],
    "06": [
      { code: "058", name: "Thành phố Bắc Kạn", type: "Thành phố" },
      { code: "066", name: "Huyện Na Rì", type: "Huyện" },
    ],
    "04": [
      { code: "040", name: "Thành phố Cao Bằng", type: "Thành phố" },
      { code: "046", name: "Huyện Trà Lĩnh", type: "Huyện" },
    ],
  },
  wards: {
    "001": [
      { code: "00001", name: "Phường Phúc Xá", type: "Phường" },
      { code: "00004", name: "Phường Trúc Bạch", type: "Phường" },
      { code: "00006", name: "Phường Vĩnh Phúc", type: "Phường" },
    ],
    "760": [
      { code: "26734", name: "Phường Tân Định", type: "Phường" },
      { code: "26740", name: "Phường Bến Nghé", type: "Phường" },
      { code: "26743", name: "Phường Bến Thành", type: "Phường" },
    ],
    "767": [
      { code: "26830", name: "Phường Thảo Điền", type: "Phường" },
      { code: "26833", name: "Phường An Phú", type: "Phường" },
    ],
  },
};
