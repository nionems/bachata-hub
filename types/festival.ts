export interface Festival {
  id: string;
  name: string;
  date: string;
  time: string;
  startTime?: string;
  endTime?: string;
  startDate?: string;
  endDate?: string;
  location: string;
  state: string;
  country?: string;
  address?: string;
  imageUrl?: string;
  websiteUrl?: string;
  ticketLink?: string;
  eventLink?: string;
  festivalLink?: string;
  googleMapLink?: string;
  description?: string;
  price?: string;
  ambassadorCode?: string;
  danceStyles?: string[] | string;
  featured?: 'yes' | 'no';
  published?: boolean;
  status?: 'pending' | 'approved' | 'rejected';
  instagramLink?: string;
  facebookLink?: string;
}