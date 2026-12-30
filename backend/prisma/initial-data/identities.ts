type ProfileIdentity = {
  role: "doctor" | "patient";
  profileId: number;
  phone: string;
};

export const users = [
  {
    "role": "doctor",
    "profileId": 1,
    "phone": "0000000001"
  },
  {
    "role": "doctor",
    "profileId": 2,
    "phone": "0000000002"
  },
  {
    "role": "doctor",
    "profileId": 3,
    "phone": "0000000003"
  },
  {
    "role": "doctor",
    "profileId": 4,
    "phone": "0000000004"
  },
  {
    "role": "patient",
    "profileId": 1,
    "phone": "0000000101"
  },
  {
    "role": "patient",
    "profileId": 2,
    "phone": "0000000102"
  },
  {
    "role": "patient",
    "profileId": 3,
    "phone": "0000000103"
  },
  {
    "role": "patient",
    "profileId": 4,
    "phone": "0000000104"
  },
  {
    "role": "patient",
    "profileId": 5,
    "phone": "0000000105"
  },
  {
    "role": "patient",
    "profileId": 6,
    "phone": "0000000106"
  }
] satisfies ProfileIdentity[];

export const demoAccounts = [
  {
    "phone": "9123456789",
    "role": "patient",
    "profileId": 1
  },
  {
    "phone": "9134567890",
    "role": "patient",
    "profileId": 2
  },
  {
    "phone": "9145678901",
    "role": "patient",
    "profileId": 3
  },
  {
    "phone": "9012345678",
    "role": "doctor",
    "profileId": 1
  },
  {
    "phone": "9023456789",
    "role": "doctor",
    "profileId": 2
  },
  {
    "phone": "9034567890",
    "role": "doctor",
    "profileId": 3
  }
] satisfies ProfileIdentity[];
