import { SearchFoundProps } from '@/types/search/SearchFoundProps';
export default function SearchFound({ name , description, company }: SearchFoundProps) {
    return (
        <div>
            <h2>{name}</h2>
            <p>{description}</p>
            <div>
                <p>{company.name}</p>
                <p>{company.mail}</p>
                <p>{company.tel}</p>
            </div>
        </div>
    );
}
